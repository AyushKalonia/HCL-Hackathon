# Stage 1: Problem Framing — EduVector

**Team:** Ratnesh Yadav (Frontend & Student Experience), Ayush Kalonia (Backend & System Architecture), Deepanshu (AI & Admin Dashboard)

## 1. Domain

- **Domain:** Education
- **Focus Area:** Higher Education Admissions
- **Project Name:** EduVector

Our team chose the higher education admission process as the area to work on. We looked at some common difficulties students face while applying to colleges and the work admission staff have to do while checking applications.

---

## 2. Problems We Identified

After discussing the admission process, we shortlisted three problems.

### Problem 1: Incomplete Applications and Document Mismatches

**Who faces this problem?**
- Students applying to colleges and universities.
- Admission officers who check application forms and supporting documents.

**What happens?**  
Students sometimes leave fields incomplete, forget to upload required documents, or enter details that do not match their documents. For example, a student might enter 91% in the application form while their Class 12 marksheet shows 89%.

**Why is this a problem?**
- Students have to correct and submit their applications again.
- They may not understand exactly what went wrong.
- Officers have to spend time finding missing details and checking mismatches.

### Problem 2: Difficulty Understanding Admission Requirements

**Who faces this problem?**
- Students applying to different colleges and universities.
- Students applying for the first time.

**What happens?**  
Information about eligibility, required documents, deadlines, and admission procedures is often available across different webpages and documents. Students may find it difficult to understand which requirements apply to their chosen course.

**Why is this a problem?**
- Students may misunderstand eligibility criteria.
- They may miss deadlines or upload the wrong documents.
- They may need to contact admission offices repeatedly for clarification.

### Problem 3: Manual Verification and Delays in Resolving Issues

**Who faces this problem?**
- Admission officers and administrative staff.
- Students waiting for their application to be reviewed.

**What happens?**  
Officers often have to check applications one by one, compare details with uploaded documents, identify mistakes, and inform students about corrections. When there are many applications, this work can take considerable time.

**Why is this a problem?**
- Checking every application manually takes time.
- Students may have to wait to know whether any correction is needed.
- It can be difficult for officers to keep track of pending issues and corrected applications.

---

## 3. Problem Selected by Our Team

**Selected Problem:** Incomplete Admission Applications and the Manual Verification Work They Create

We decided to work on **Problems 1 and 3** together because they are closely related.

When students submit incomplete applications or documents with mismatched details, admission officers have to identify these issues manually. They then need to contact students, wait for corrections, and check the applications again.

This creates extra work for admission staff and can delay the review process for students.

Instead of treating these as two separate problems, we want to improve this complete process—from finding an issue in an application to getting it corrected and reviewed.

We selected this problem because it affects both students and admission officers, and we can build and demonstrate a practical solution within the hackathon.

---

## 4. Research and Evidence

We looked at existing reports and studies to understand whether these problems occur in real admission processes.

- A study of IGNOU's technology-enabled admission system discusses difficulties with filling online forms, uploading documents, incomplete applications, and application screening.
- A University of Warwick report on higher education access in Haryana discusses difficulties students face with reliable information and completing digital applications. It also highlights the additional work that incomplete or incorrect forms can create for college staff.
- A 2024 Centre for Social and Economic Progress report on RTE admissions discusses documentation and digital literacy barriers, including cases where documentation issues can affect admission.

This research helped us understand that problems with online applications and document submission are worth exploring.

---

## 5. What We Plan to Build

We plan to build **EduVector**, a platform that helps students and admission officers check and manage admission applications.

The main idea is to make it easier to find mistakes in applications and keep track of the corrections needed.

The platform is expected to have the following features:

1. Students can fill out their admission application forms.
2. They can upload documents such as Class 10 and Class 12 marksheets.
3. The system uses AI to read relevant information from uploaded documents.
4. It compares the extracted information with the details entered in the application.
5. It highlights missing documents, incomplete fields, and possible mismatches.
6. Students receive an explanation of the issue and can make the required corrections.
7. Students can check their application status and submit corrected information.
8. Admission officers get a dashboard where they can view applications and the issues found.
9. Officers can review documents, request corrections, add remarks, and update the application status.

AI will only help with reading documents and identifying possible issues. It will not make admission decisions. The admission officer will check the information and remain responsible for the final decision.

---

## 6. Problem We Have Not Selected

**Difficulty Understanding Admission Requirements**

We decided not to include this problem in our current scope.

A system that gives admission guidance would need accurate and updated information about each university, course, eligibility rule, and deadline. Building and maintaining that information would make the project much broader.

We may consider adding this feature later using verified admission information from universities.

---

## 7. What We Expect to Demonstrate

By the end of the hackathon, we want to show the following workflow:

- A student fills in an application and uploads sample documents.
- The system checks whether the required documents are present.
- AI extracts relevant information from the documents.
- The system highlights missing information or differences between the form and documents.
- The student can understand the issue, correct the details, and resubmit.
- An admission officer can view the application, check the flagged issues, and record the outcome of the review.

We will use sample documents and fictional student details for the demonstration.

---

## 8. Stage 1 Summary

Our team selected the problem of incomplete admission applications and the manual verification work that follows.

We are addressing both the student side, where mistakes need to be identified and corrected, and the officer side, where applications need to be checked and issues need to be resolved.

In the next stage, we will work on the application flow, system design, database structure, AI integration, and security requirements.
