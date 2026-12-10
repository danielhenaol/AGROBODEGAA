package com.agrobodega.infrastructure.controller;

import com.agrobodega.application.dto.request.EntryRequestDTO;
import com.agrobodega.application.dto.response.EntryReceiptResponseDTO;
import com.agrobodega.application.service.InventoryService;
import com.agrobodega.infrastructure.security.Roles;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/entries")
@CrossOrigin(origins = "*")
public class EntryMovementController {

    private final InventoryService inventoryService;

    public EntryMovementController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    /** Entradas agrupadas: cada elemento es una entrada con todas sus lineas. */
    @GetMapping
    public ResponseEntity<List<EntryReceiptResponseDTO>> getEntries(Authentication auth) {
        List<EntryReceiptResponseDTO> list = inventoryService.getEntries();
        if (!Roles.isOwner(auth)) {
            list.forEach(EntryMovementController::hideCommissions);
        }
        return ResponseEntity.ok(list);
    }

    /** Registra una entrada completa (varias lineas) en una sola operacion. */
    @PostMapping
    public ResponseEntity<EntryReceiptResponseDTO> registerEntry(@Valid @RequestBody EntryRequestDTO request, Authentication auth) {
        EntryReceiptResponseDTO receipt = inventoryService.registerEntry(request);
        if (!Roles.isOwner(auth)) {
            hideCommissions(receipt);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(receipt);
    }

    /** Las comisiones son informacion economica: solo las ve el propietario. */
    private static void hideCommissions(EntryReceiptResponseDTO receipt) {
        receipt.setTotalCommission(null);
        if (receipt.getItems() != null) {
            receipt.getItems().forEach(i -> i.setCommissionAmount(null));
        }
    }
}
