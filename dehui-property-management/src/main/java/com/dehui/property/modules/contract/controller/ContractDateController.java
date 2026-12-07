package com.dehui.property.modules.contract.controller;

import com.dehui.property.common.ApiResponse;
import com.dehui.property.modules.contract.application.ContractApplicationService;
import com.dehui.property.modules.contract.dto.ContractDateUpdateRequest;
import com.dehui.property.modules.contract.dto.ContractResponse;
import com.dehui.property.modules.contract.dto.ContractUpdateRequest;
import org.springframework.web.bind.annotation.GetMapping;
import com.dehui.property.security.AuthInterceptor;
import com.dehui.property.security.AuthPrincipal;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContractDateController {
    private final ContractApplicationService contracts;

    public ContractDateController(ContractApplicationService contracts) {
        this.contracts = contracts;
    }

    @GetMapping("/contracts/{id}/overview")
    public ApiResponse<ContractResponse> overview(@PathVariable Long id) {
        return ApiResponse.success(contracts.overview(id));
    }

    @PutMapping("/contracts/{id}/overview")
    public ApiResponse<ContractResponse> updateOverview(
            @PathVariable Long id, @Valid @RequestBody ContractUpdateRequest request,
            @RequestAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE) AuthPrincipal principal) {
        return ApiResponse.success(contracts.updateOverview(id, request, principal.userId()));
    }

    @PutMapping("/contracts/{id}/dates")
    public ApiResponse<ContractResponse> updateDates(
            @PathVariable Long id,
            @Valid @RequestBody ContractDateUpdateRequest request,
            @RequestAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE) AuthPrincipal principal
    ) {
        return ApiResponse.success(contracts.correctDates(id, request, principal.userId()));
    }
}
