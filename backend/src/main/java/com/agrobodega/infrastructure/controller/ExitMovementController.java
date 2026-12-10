package com.agrobodega.infrastructure.controller;

import com.agrobodega.application.dto.request.ExitRequestDTO;
import com.agrobodega.application.dto.response.ExitReceiptResponseDTO;
import com.agrobodega.application.service.InventoryService;
import com.agrobodega.infrastructure.security.Roles;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/exits")
@CrossOrigin(origins = "*")
public class ExitMovementController {

    private final InventoryService inventoryService;

    public ExitMovementController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    /** Salidas agrupadas: cada elemento es una salida con todas sus lineas. */
    @GetMapping
    public ResponseEntity<List<ExitReceiptResponseDTO>> getExits(Authentication auth) {
        List<ExitReceiptResponseDTO> list = inventoryService.getExits();
        if (!Roles.isOwner(auth)) {
            list.forEach(ExitMovementController::hideCommissions);
        }
        return ResponseEntity.ok(list);
    }

    /** Registra una salida completa (varias lineas) en una sola operacion. */
    @PostMapping
    public ResponseEntity<ExitReceiptResponseDTO> registerExit(@Valid @RequestBody ExitRequestDTO request, Authentication auth) {
        ExitReceiptResponseDTO receipt = inventoryService.registerExit(request);
        if (!Roles.isOwner(auth)) {
            hideCommissions(receipt);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(receipt);
    }

    /** Las comisiones son informacion economica: solo las ve el propietario. */
    private static void hideCommissions(ExitReceiptResponseDTO receipt) {
        receipt.setTotalCommission(null);
        if (receipt.getItems() != null) {
            receipt.getItems().forEach(i -> i.setCommissionAmount(null));
        }
    }
}
