
package com.anjali.campusplacement.controller;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.anjali.campusplacement.entity.Student;
import com.anjali.campusplacement.repository.StudentRepository;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "http://localhost:5173")
public class StudentController {

    private final StudentRepository studentRepository;

    private final Path uploadDirectory =
            Paths.get("uploads", "resumes").toAbsolutePath().normalize();

    public StudentController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @GetMapping("/profile")
    public Student getMyProfile(Authentication authentication) {

        String email = authentication.getName();

        return studentRepository.findByEmail(email)
                .orElseGet(() -> {
                    Student student = new Student();
                    student.setEmail(email);
                    return studentRepository.save(student);
                });
    }

    @PutMapping("/profile")
    public Student updateMyProfile(
            @RequestBody Student student,
            Authentication authentication) {

        String email = authentication.getName();

        Student existingStudent = studentRepository.findByEmail(email)
                .orElseGet(() -> {
                    Student newStudent = new Student();
                    newStudent.setEmail(email);
                    return newStudent;
                });

        existingStudent.setName(student.getName());
        existingStudent.setDepartment(student.getDepartment());
        existingStudent.setSkills(student.getSkills());
        existingStudent.setCgpa(student.getCgpa());
        existingStudent.setPhone(student.getPhone());

        return studentRepository.save(existingStudent);
    }

    @PostMapping(value = "/profile/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Student uploadResume(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        if (file.isEmpty() || file.getSize() > 5 * 1024 * 1024) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Select a PDF file up to 5 MB.");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null ||
                !originalName.toLowerCase().endsWith(".pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Only PDF files are allowed.");
        }

        try (InputStream input = file.getInputStream()) {
            byte[] header = input.readNBytes(5);

            if (!new String(header).equals("%PDF-")) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid PDF file.");
            }

            Files.createDirectories(uploadDirectory);

            String fileName = UUID.randomUUID() + ".pdf";
            Path target = uploadDirectory.resolve(fileName).normalize();

            if (!target.startsWith(uploadDirectory)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid file path.");
            }

            try (InputStream uploadInput = file.getInputStream()) {
                Files.copy(uploadInput, target);
            }

            String email = authentication.getName();

            Student student = studentRepository.findByEmail(email)
                    .orElseGet(() -> {
                        Student newStudent = new Student();
                        newStudent.setEmail(email);
                        return newStudent;
                    });

            String oldResume = student.getResumeUrl();
            student.setResumeUrl(fileName);

            Student savedStudent = studentRepository.save(student);

            if (oldResume != null &&
                    oldResume.matches("[a-fA-F0-9-]+\\.pdf")) {
                Files.deleteIfExists(
                        uploadDirectory.resolve(oldResume).normalize());
            }

            return savedStudent;

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Resume upload failed.");
        }
    }

    @GetMapping("/profile/resume")
    public ResponseEntity<Resource> downloadResume(
            Authentication authentication) {

        String email = authentication.getName();

        Student student = studentRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student profile not found."));

        String fileName = student.getResumeUrl();

        if (fileName == null ||
                !fileName.matches("[a-fA-F0-9-]+\\.pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Resume not found.");
        }

        Path filePath = uploadDirectory.resolve(fileName).normalize();

        if (!filePath.startsWith(uploadDirectory) ||
                !Files.exists(filePath)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Resume file not found.");
        }

        Resource resource = new FileSystemResource(filePath);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename("resume.pdf")
                                .build().toString())
                .body(resource);
    }

    @DeleteMapping("/profile/resume")
    public ResponseEntity<String> deleteResume(
            Authentication authentication) {

        String email = authentication.getName();

        Student student = studentRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student not found."));

        String fileName = student.getResumeUrl();

        if (fileName == null || fileName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "No resume found.");
        }

        if (!fileName.matches("[a-fA-F0-9-]+\\.pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid resume filename.");
        }

        Path resumePath = uploadDirectory.resolve(fileName).normalize();

        if (!resumePath.startsWith(uploadDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid resume path.");
        }

        try {
            Files.deleteIfExists(resumePath);
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to delete resume file.");
        }

        student.setResumeUrl(null);
        studentRepository.save(student);

        return ResponseEntity.ok("Resume deleted successfully.");
    }

    @PostMapping
    public Student addStudent(@RequestBody Student student) {
        return studentRepository.save(student);
    }

    @GetMapping
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    @GetMapping("/{id}/resume")
    public ResponseEntity<Resource> viewStudentResume(
            @PathVariable Long id) {

        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student not found."));

        String fileName = student.getResumeUrl();

        if (fileName == null ||
                !fileName.matches("[a-fA-F0-9-]+\\.pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Student has not uploaded a resume.");
        }

        Path filePath = uploadDirectory.resolve(fileName).normalize();

        if (!filePath.startsWith(uploadDirectory) ||
                !Files.exists(filePath)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Resume file not found.");
        }

        Resource resource = new FileSystemResource(filePath);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline()
                                .filename("student-resume.pdf")
                                .build().toString())
                .body(resource);
    }

    @GetMapping("/{id}")
    public Student getStudentById(@PathVariable Long id) {
        return studentRepository.findById(id).orElse(null);
    }

    @PutMapping("/{id}")
    public Student updateStudent(
            @PathVariable Long id,
            @RequestBody Student student) {

        return studentRepository.findById(id).map(existingStudent -> {
            existingStudent.setName(student.getName());
            existingStudent.setEmail(student.getEmail());
            existingStudent.setDepartment(student.getDepartment());
            existingStudent.setSkills(student.getSkills());
            existingStudent.setCgpa(student.getCgpa());
            existingStudent.setPhone(student.getPhone());
            existingStudent.setResumeUrl(student.getResumeUrl());

            return studentRepository.save(existingStudent);
        }).orElse(null);
    }

    @DeleteMapping("/{id}")
    public String deleteStudent(@PathVariable Long id) {

        if (!studentRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Student not found");
        }

        studentRepository.deleteById(id);

        return "Student deleted successfully";
    }
}
