package com.example.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
public class DummyStorageService implements StorageService {
    @Override
    public String store(MultipartFile file) {
        // Simulate storage delay
        try {
            Thread.sleep(500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        // Return a dummy URL
        return "https://dummy-storage.com/files/" + UUID.randomUUID() + "-" + file.getOriginalFilename();
    }
}
