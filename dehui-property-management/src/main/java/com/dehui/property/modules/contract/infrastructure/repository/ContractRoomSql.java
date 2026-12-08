package com.dehui.property.modules.contract.infrastructure.repository;

/** Shared read rules for the tenant archive and the building room ledger. */
public final class ContractRoomSql {

    public static final String ROOM_LINKS = """
            SELECT contract_id, room_id FROM contract_room WHERE deleted = 0
            UNION ALL
            SELECT legacy.id AS contract_id, legacy.room_id
            FROM contract legacy
            WHERE legacy.deleted = 0 AND legacy.room_id IS NOT NULL
              AND NOT EXISTS (
                  SELECT 1 FROM contract_room linked
                  WHERE linked.contract_id = legacy.id AND linked.deleted = 0
              )
            """;

    private static final String STARTS_ON = """
            GREATEST(contract_record.start_date, COALESCE(contract_record.effective_date, contract_record.start_date))
            """.strip();

    public static final String CURRENT_CONTRACT = "contract_record.status = 'ACTIVE' AND "
            + STARTS_ON + " <= CURRENT_DATE AND contract_record.end_date >= CURRENT_DATE";

    public static final String FUTURE_CONTRACT = "contract_record.status = 'ACTIVE' AND "
            + STARTS_ON + " > CURRENT_DATE AND contract_record.end_date >= " + STARTS_ON;

    private ContractRoomSql() {
    }
}
