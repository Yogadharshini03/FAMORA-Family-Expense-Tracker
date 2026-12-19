package com.famora.service;

import com.famora.exception.BadRequestException;
import com.famora.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp", "pdf");
    private final Path rootDir;

    public FileStorageService(@Value("${famora.upload.dir:./uploads}") String uploadDir) {
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize upload directory", e);
        }
    }

    public StoredFile storeReceipt(MultipartFile file, Long familyId) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Receipt file cannot be empty.");
        }
        String original = file.getOriginalFilename() == null ? "receipt" : file.getOriginalFilename();
        String safeOriginal = Paths.get(original).getFileName().toString();
        String ext = "";
        int dot = safeOriginal.lastIndexOf('.');
        if (dot >= 0 && dot < safeOriginal.length() - 1) {
            ext = safeOriginal.substring(dot + 1).toLowerCase();
        }
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Only PNG, JPG, JPEG, WEBP, and PDF receipt files are allowed.");
        }
        try {
            Path familyDir = rootDir.resolve("family-" + familyId).normalize();
            if (!familyDir.startsWith(rootDir)) {
                throw new BadRequestException("Invalid upload path.");
            }
            Files.createDirectories(familyDir);
            String filename = UUID.randomUUID().toString().replace("-", "") + "." + ext;
            Path target = familyDir.resolve(filename).normalize();
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile("/api/files/receipts/" + filename, safeOriginal, filename);
        } catch (IOException e) {
            throw new BadRequestException("Failed to store receipt file.");
        }
    }

    public Resource loadReceipt(Long familyId, String filename) {
        try {
            String cleanName = Paths.get(filename).getFileName().toString();
            Path target = rootDir.resolve("family-" + familyId).resolve(cleanName).normalize();
            if (!target.startsWith(rootDir) || !Files.exists(target)) {
                throw new ResourceNotFoundException("Receipt file not found.");
            }
            return new UrlResource(target.toUri());
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Receipt file not found.");
        }
    }

    public record StoredFile(String url, String originalName, String storedName) {}
}
