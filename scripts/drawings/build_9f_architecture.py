"""Build 9F cutaway GLBs from the registered CAD extract. Requires Shapely 2, NumPy and mapbox-earcut."""
import argparse
import base64
import hashlib
import json
import shutil
import struct
from pathlib import Path

import mapbox_earcut
import numpy as np
from shapely.geometry import LineString, Polygon, Point, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

SOURCE = 'd0fff4bf13da093019046296b88d960ae7bc6b3b9cfcfa0f179ef38919702b92'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()


def polygons(geom):
    if geom.geom_type == 'Polygon':
        yield geom
    elif hasattr(geom, 'geoms'):
        for item in geom.geoms:
            yield from polygons(item)


def surface(footprint, bottom, top, origin):
    triangles = []
    for poly in polygons(footprint):
        if poly.area < 1e-8:
            continue
        poly = orient(poly, sign=1)
        rings = [list(r.coords)[:-1] for r in [poly.exterior, *poly.interiors]]
        xy = np.asarray([p for ring in rings for p in ring], dtype='float64') - origin
        ends = np.cumsum([len(r) for r in rings], dtype='uint32')
        faces = mapbox_earcut.triangulate_float64(xy, ends).reshape(-1, 3)
        def plane(y):
            return np.column_stack((xy[:, 0], np.full(len(xy), y), xy[:, 1]))
        high, low = plane(top), plane(bottom)
        triangles.extend(high[faces[:, ::-1]])
        triangles.extend(low[faces])
        start = 0
        for end in ends:
            i = np.arange(start, end)
            j = np.roll(i, -1)
            triangles.extend(np.stack((low[i], high[i], high[j]), axis=1))
            triangles.extend(np.stack((low[i], high[j], low[j]), axis=1))
            start = end
    return triangles


class Model:
    def __init__(self, prior=None):
        self.doc = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
                    **{k: [] for k in ('nodes', 'materials', 'bufferViews', 'accessors', 'meshes')}}
        self.bin = bytearray()
        if prior:
            raw = prior.read_bytes()
            length, = struct.unpack_from('<I', raw, 12)
            self.doc = json.loads(raw[20:20 + length])
            self.bin.extend(raw[28 + length:])
        self.colors = {}

    def node(self, name, **kw):
        nodes = self.doc['nodes']
        nodes.append({'name': name, **kw})
        return len(nodes) - 1

    def material(self, color, opacity):
        key = (color, opacity)
        if key not in self.colors:
            srgb = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
            linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in srgb]
            self.colors[key] = len(self.doc['materials'])
            self.doc['materials'].append({'name': '#' + color, 'doubleSided': True,
                'alphaMode': 'BLEND' if opacity < 1 else 'OPAQUE', 'pbrMetallicRoughness': {
                'baseColorFactor': [*linear, opacity], 'metallicFactor': 0, 'roughnessFactor': .8}})
        return self.colors[key]

    def attribute(self, points):
        data = np.asarray(points, dtype='<f4').reshape(-1, 3)
        views, accessors = self.doc['bufferViews'], self.doc['accessors']
        views.append({'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': data.nbytes, 'target': 34962})
        self.bin.extend(data.tobytes())
        accessors.append({'bufferView': len(views)-1, 'componentType': 5126, 'count': len(data),
                          'type': 'VEC3', 'min': data.min(axis=0).tolist(), 'max': data.max(axis=0).tolist()})
        return len(accessors)-1

    def mesh(self, name, triangles, color, alpha, extras, translation=None):
        triangles = np.asarray(triangles, dtype=np.float32).reshape(-1, 3, 3)
        normals = np.cross(triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0])
        lengths = np.linalg.norm(normals, axis=1)
        valid = lengths > 1e-10
        normals = normals[valid] / lengths[valid, None]
        prim = {'attributes': {'POSITION': self.attribute(triangles[valid]),
                               'NORMAL': self.attribute(np.repeat(normals, 3, axis=0))},
                'material': self.material(color, alpha)}
        meshes = self.doc['meshes']
        meshes.append({'name': name, 'primitives': [prim]})
        return self.node(name, mesh=len(meshes)-1, extras=extras, translation=translation or [0, 0, 0])

    def save(self, path):
        self.doc['buffers'] = [{'byteLength': len(self.bin)}]
        data = pack(self.doc)
        data += b' ' * (-len(data) % 4)
        path.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(data) + len(self.bin))
                         + struct.pack('<I4s', len(data), b'JSON') + data
                         + struct.pack('<I4s', len(self.bin), b'BIN\0') + self.bin)


def build_parts(entities):
    # Use closed CAD outlines where the layer represents material. Open strokes
    # retain their plan trajectory. Their rendering width is a display parameter.
    specs = [
        ('楼板投影', ['EOS'], 'fill', -.16, 0, 'E6EDF2', 1, 0),
        ('结构柱', ['S-COLUMN柱子轮廓线'], 'fill', 0, 1.55, 'A6B6C2', 1, 0),
        ('新建隔墙', ['AR-WALL新建墙体', 'AR-WALL新建墙体填充'], 'wall', 0, 1.3, 'CBD5DE', 1, .015),
        ('原墙体', ['S-WALL原墙体线'], 'stroke', 0, 1.3, 'B5C4D0', 1, .023),
        ('室内玻璃隔断', ['DS-GLASS室内玻璃墙'], 'wall', 0, 1.3, 'DFEBF0', .30, .009),
        ('幕墙平面轮廓', ['CW'], 'stroke', 0, .24, '60798A', 1, .011),
        ('窗框定位', ['WINDOW'], 'stroke', .72, .86, '60798A', 1, .015),
        ('楼梯平面投影', ['BS-STAIR楼梯', 'A土建类-2.土建楼梯'], 'stroke', .012, .07, '526A7B', 1, .019),
        ('电梯平面投影', ['BS-LIFT电梯'], 'stroke', .012, .12, '526A7B', 1, .022),
        ('门扇与开启线', ['DS-DOOR门', 'DOOR(门)', 'M门类-2.新建门', 'A土建类-6.土建门', 'DOOR_FIRE'], 'stroke', .018, .038, '60798A', 1, .009)]
    for name, layers, mode, low, high, color, alpha, width in specs:
        print(name, flush=True)
        rows = [e for e in entities if e['layer'] in layers]
        fills, lines = [], []
        for row in rows:
            pts = row['points']
            if len(pts) < 2:
                continue
            if pts[0] == pts[-1] and len(pts) >= 4 and mode != 'stroke':
                poly = Polygon(pts).buffer(0)
                if mode == 'fill' or (poly.area < 10 and 2 * poly.area / max(poly.length, .001) < .45):
                    fills.append(poly)
                    continue
            if width:
                lines.append(LineString(pts))
        if lines:
            fills.extend(line.buffer(width / 2, cap_style=2, join_style=2) for line in lines)
        geometry = unary_union(fills).simplify(.001, preserve_topology=True)
        yield name, surface(geometry, low, high, [0, 0]), color, alpha, {
            'source': '9F-21', 'sourceLayers': layers, 'refs': [r['ref'] for r in rows],
            'displayY': [low, high], 'displayStrokeWidth': width, 'basis': '竣工平面取位；剖切高度与投影厚度示意'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ['dwg', 'pilot', 'previous', 'output']:
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    read = lambda p: json.loads(p.read_text())
    model = args.pilot / 'model'
    base = read(model / 'floor-base.json')
    meta = read(args.previous / '楼层模型与图纸清单.json')
    if {digest(args.dwg.read_bytes()), base['sourceSHA256'], meta['docs']['9F-21']['sha256']} != {SOURCE}:
        raise ValueError('9F DWG revision mismatch')
    output = args.output
    output.mkdir(parents=True, exist_ok=True)
    modules = output / '空间模块'
    modules.mkdir(exist_ok=True)
    bare, merged = Model(), Model(args.previous / '楼层.glb')
    floor = bare.node('9F 建筑底图', children=[1, 2], extras={'sourceSHA256': SOURCE, 'unit': 'm'})
    bare.node('建筑底模及共用墙柱', children=[])
    bare.node('可定位空间', children=[])
    nodes = merged.doc['nodes']
    arch, rooms, _ = nodes[0]['children']
    assert nodes[arch]['name'] == '建筑底模及共用墙柱' and nodes[rooms]['name'] == '可定位房间'
    nodes[arch]['children'] = []
    nodes[rooms]['children'] = [i for i in nodes[rooms]['children'] if nodes[i].get('extras', {}).get('sharedEquipment')]
    for name, triangles, color, alpha, extras in build_parts(base['entities']):
        for doc, group in [(bare, 1), (merged, arch)]:
            doc.doc['nodes'][group]['children'].append(doc.mesh(name, triangles, color, alpha, extras))
    manifest = []
    for room in read(model / 'rooms.json'):
        anchor, geom = room['anchor'], room['geometry']
        ident = room['spaceId']
        evidence = '候选面' if geom else '点位'
        origin = [anchor[0], 0, anchor[1]]
        geom = shape(geom) if geom else Point(anchor).buffer(.13, resolution=8)
        triangles = surface(geom, .002, .008, anchor)
        extras = {'spaceId': ident, 'code': ident, 'source': '9F-21', 'name': room['name'],
                  'anchor': anchor, 'basis': evidence + ' · ' + ', '.join(room['sourceHandles']),
                  'roomId': None, 'module': {'floorOrigin': origin}, 'boundaryStatus': evidence}
        local = Model()
        for doc, group in [(bare, 2), (merged, rooms), (local, None)]:
            idx = doc.mesh(room['name'], triangles, 'F5F8FA' if evidence == '候选面' else '758997',
                           1, extras, origin if group is not None else None)
            if group is not None:
                doc.doc['nodes'][group]['children'].append(idx)
        local.save(modules / (ident + '.glb'))
        manifest.append({**extras, 'modulePath': '空间模块/' + ident + '.glb'})
    bare.save(output / '9F-三维建筑底图.glb')
    merged.save(output / '楼层.glb')
    raw = (output / '楼层.glb').read_bytes()
    shutil.copy2(args.previous / '三维浏览.js', output)
    shutil.copy2(args.previous / '打开楼层.html', output)
    (output / '楼层数据.js').write_bytes(b'window.floorMeta=' + pack(meta) + b';window.floorBinary="' + base64.b64encode(raw) + b'";')
    shutil.copytree(args.previous / '原图', output / '原图', dirs_exist_ok=True)
    (output / '楼层清单.json').write_bytes(pack({'level': '9F', 'sourceSHA256': SOURCE, 'elevation': None,
        'version': '2026-12-07', 'registration': read(model / 'coordinate-registration.json'),
        'spaces': manifest, 'glbSha256': digest(raw), 'architectureSha256': digest((output / '9F-三维建筑底图.glb').read_bytes()),
        'pending': ['建筑绝对标高及跨层接口', '现场墙高、窗台、板厚及洞口', '空间边界及业务房间绑定']}))


if __name__ == '__main__':
    main()
