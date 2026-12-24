import { useEffect, useState } from "react";
import "./App.css";

const API = "https://campusconnect-dlw2.onrender.com";

async function apiFetch(url, options = {}) {
  const token = localStorage.getItem("campusToken");

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (response.status === 401) {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    localStorage.removeItem("campusRole");
    window.location.reload();
    throw new Error("Session expired. Please login again.");
  }

  return response;
}

async function testStudentSecurity() {
  try {
    const studentId = 999999;

    const tests = [
      { method: "GET", url: `${API}/api/students` },
      { method: "POST", url: `${API}/api/students`, body: {} },
      { method: "PUT", url: `${API}/api/students/${studentId}`, body: {} },
      { method: "DELETE", url: `${API}/api/students/${studentId}` }
    ];

    const results = [];

    for (const test of tests) {
      const response = await apiFetch(test.url, {
        method: test.method,
        headers: test.body ? { "Content-Type": "application/json" } : {},
        ...(test.body ? { body: JSON.stringify(test.body) } : {})
      });

      results.push({
        method: test.method,
        status: response.status
      });
    }

    console.table(results);

    const allBlocked = results.every(
      (result) => result.status === 403
    );

    if (allBlocked) {
      alert("Success! Student cannot view, add, edit or delete student records.");
    } else {
      alert(
        "Security Test Results:\n" +
        results.map((result) => `${result.method}: ${result.status}`).join("\n")
      );
    }
  } catch (error) {
    console.error("Security test error:", error);
    alert(error.message || "Could not connect to backend.");
  }
}

function ApplicationTracker({ status }) {
  const stages = ["APPLIED", "SHORTLISTED", "SELECTED"];
  const currentStatus = (status || "APPLIED").toUpperCase();
  const rejected = currentStatus === "REJECTED";
  const currentIndex = stages.indexOf(currentStatus);
  const progress = rejected ? 0 : Math.max(0, currentIndex) / 2 * 100;

  return (
    <div style={{ minWidth: "220px", padding: "12px 4px" }}>
      {rejected ? (
        <div>
          <span style={{
            display: "inline-block",
            padding: "6px 12px",
            borderRadius: "20px",
            background: "#fff0f1",
            color: "#dc3545",
            fontSize: "12px",
            fontWeight: 700
          }}>
            REJECTED
          </span>
          <p style={{ color: "#8992a5", fontSize: "11px", margin: "8px 0 0" }}>
            This application was not selected.
          </p>
        </div>
      ) : (
        <>
          <div style={{
            height: "6px",
            background: "#e9edf4",
            borderRadius: "10px",
            margin: "8px 8px 14px",
            overflow: "hidden"
          }}>
            <div style={{
              width: `${progress}%`,
              height: "100%",
              background: "#16a36a",
              borderRadius: "10px",
              transition: "width 0.3s ease"
            }} />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
            {stages.map((stage, index) => {
              const completed = index <= currentIndex;

              return (
                <div key={stage} style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "6px",
                  flex: 1
                }}>
                  <span style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    background: completed ? "#16a36a" : "#e9edf4",
                    color: completed ? "#fff" : "#8992a5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "11px",
                    fontWeight: 700
                  }}>
                    {completed ? "✓" : index + 1}
                  </span>
                  <span style={{
                    fontSize: "10px",
                    fontWeight: completed ? 700 : 500,
                    color: completed ? "#16a36a" : "#8992a5",
                    textAlign: "center"
                  }}>
                    {stage}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function formatApplicationDate(value) {
  if (!value) return "Date unavailable";

  let date;

  if (Array.isArray(value)) {
    date = new Date(
      value[0],
      value[1] - 1,
      value[2],
      value[3] || 0,
      value[4] || 0,
      value[5] || 0
    );
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("campusToken")
  );

  const [userRole, setUserRole] = useState(
    localStorage.getItem("campusRole") || "STUDENT"
  );

  const isAdmin = userRole === "ADMIN";

  const [activeSection, setActiveSection] = useState("dashboard");
  const [authPage, setAuthPage] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [authData, setAuthData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applyingCompany, setApplyingCompany] = useState(null);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
    cgpa: "",
    skills: "",
    resumeUrl: ""
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  const [selectedResume, setSelectedResume] = useState(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeDownloading, setResumeDownloading] = useState(false);
  const [resumeDeleting, setResumeDeleting] = useState(false);
  const [resumeMessage, setResumeMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [placementLoading, setPlacementLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showPlacementForm, setShowPlacementForm] = useState(false);

  const [editId, setEditId] = useState(null);
  const [companyEditId, setCompanyEditId] = useState(null);
  const [placementEditId, setPlacementEditId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [placementSearch, setPlacementSearch] = useState("");
  const [placementStatusFilter, setPlacementStatusFilter] = useState("All");
  const [applicationSearch, setApplicationSearch] = useState("");
  const [applicationStatusFilter, setApplicationStatusFilter] = useState("All");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    department: "",
    skills: "",
    cgpa: ""
  });

  const [companyData, setCompanyData] = useState({
    name: "",
    location: "",
    jobRole: "",
    packageLpa: ""
  });

  const [placementData, setPlacementData] = useState({
    studentName: "",
    companyName: "",
    jobRole: "",
    packageLpa: "",
    status: "Pending"
  });

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    const endpoint = authPage === "login" ? "login" : "signup";

    try {
      const response = await fetch(`${API}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...authData,
          email: authData.email.trim(),
          name: authData.name.trim()
        })
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(
          responseText || `Request failed with status ${response.status}`
        );
      }

      if (authPage === "signup") {
        setAuthPage("login");
        setAuthData({
          name: "",
          email: authData.email.trim(),
          password: ""
        });
        alert("Account created successfully! Please login.");
      } else {
        const result = JSON.parse(responseText);

        if (!result.token) {
          throw new Error("Login response did not contain a token.");
        }

        const role = result.role || "STUDENT";

        localStorage.setItem("campusToken", result.token);
        localStorage.setItem("campusUser", result.name);
        localStorage.setItem("campusRole", role);

        setUserRole(role);
        setIsLoggedIn(true);
        setActiveSection("dashboard");
      }
    } catch (error) {
      console.error("Authentication error:", error);
      setAuthError(error.message || "Unable to connect to server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    localStorage.removeItem("campusRole");

    setIsLoggedIn(false);
    setUserRole("STUDENT");
    setAuthPage("login");
    setAuthData({ name: "", email: "", password: "" });
    setActiveSection("dashboard");
  };

  const fetchStudents = async () => {
    if (!isAdmin) return;

    try {
      const response = await apiFetch(`${API}/api/students`);

      if (!response.ok) throw new Error("Failed to fetch students");

      setStudents(await response.json());
    } catch (error) {
      console.error("Student error:", error);
    } finally {
      setLoading(false);
    }
  };
  const viewStudentResume = async (studentId) => {
  const newWindow = window.open("", "_blank");

  if (!newWindow) {
    alert("Please allow pop-ups for this website.");
    return;
  }

  try {
    const token = localStorage.getItem("campusToken");

    const response = await fetch(
      `${API}/api/students/${studentId}/resume`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
  const errorText = await response.text();
  throw new Error(`Error ${response.status}: ${errorText}`);
}

    const blob = await response.blob();
    const fileURL = window.URL.createObjectURL(blob);

    newWindow.location.href = fileURL;

    setTimeout(() => {
      window.URL.revokeObjectURL(fileURL);
    }, 60000);

  } catch (error) {
    newWindow.close();
    alert(error.message);
  }
};

  const fetchCompanies = async () => {
    try {
      const response = await apiFetch(`${API}/api/companies`);

      if (!response.ok) throw new Error("Failed to fetch companies");

      setCompanies(await response.json());
    } catch (error) {
      console.error("Company error:", error);
    } finally {
      setCompanyLoading(false);
    }
  };

  const fetchApplications = async () => {
    if (isAdmin) return;

    setApplicationLoading(true);

    try {
      const response = await apiFetch(`${API}/api/applications/my`);

      if (!response.ok) throw new Error("Failed to fetch applications");

      setApplications(await response.json());
    } catch (error) {
      console.error("Application error:", error);
    } finally {
      setApplicationLoading(false);
    }
  };

  const fetchProfile = async () => {
    if (isAdmin) return;

    setProfileLoading(true);

    try {
      const response = await apiFetch(`${API}/api/students/profile`);

      if (!response.ok) {
        throw new Error("Unable to load student profile.");
      }

      const data = await response.json();

      setProfile((previous) => ({
        ...previous,
        name: data.name ?? previous.name,
        email: data.email ?? previous.email,
        phone: data.phone ?? previous.phone,
        department: data.department ?? previous.department,
        cgpa: data.cgpa ?? previous.cgpa,
        skills: data.skills ?? previous.skills,
        resumeUrl: data.resumeUrl ?? previous.resumeUrl
      }));
    } catch (error) {
      console.error("Profile loading error:", error);
      alert(error.message || "Unable to load profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();

    if (isAdmin || profileSaving) return;

    setProfileSaving(true);

    const submittedProfile = {
      ...profile,
      name: profile.name.trim(),
      cgpa: Number(profile.cgpa)
    };

    try {
      const response = await apiFetch(`${API}/api/students/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: submittedProfile.name,
          department: submittedProfile.department,
          skills: submittedProfile.skills,
          cgpa: submittedProfile.cgpa,
          phone: submittedProfile.phone,
          resumeUrl: submittedProfile.resumeUrl
        })
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Unable to save profile.");
      }

      let savedData = {};

      try {
        savedData = responseText ? JSON.parse(responseText) : {};
      } catch {
        savedData = {};
      }

      const updatedProfile = {
        ...submittedProfile,
        name: savedData.name ?? submittedProfile.name,
        email: savedData.email ?? submittedProfile.email,
        phone: savedData.phone ?? submittedProfile.phone,
        department: savedData.department ?? submittedProfile.department,
        cgpa: savedData.cgpa ?? submittedProfile.cgpa,
        skills: savedData.skills ?? submittedProfile.skills,
        resumeUrl: savedData.resumeUrl ?? submittedProfile.resumeUrl
      };

      setProfile(updatedProfile);
      localStorage.setItem("campusUser", updatedProfile.name);

      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Profile saving error:", error);
      alert(error.message || "Unable to save profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const uploadResume = async () => {
    if (!selectedResume) {
      alert("Please select a PDF resume first.");
      return;
    }

    if (
      selectedResume.type !== "application/pdf" ||
      !selectedResume.name.toLowerCase().endsWith(".pdf")
    ) {
      alert("Only PDF files are allowed.");
      return;
    }

    if (selectedResume.size > 5 * 1024 * 1024) {
      alert("Resume must be smaller than 5 MB.");
      return;
    }

    setResumeUploading(true);
    setResumeMessage("");

    try {
      const formData = new FormData();
      formData.append("file", selectedResume);

      const response = await apiFetch(
        `${API}/api/students/profile/resume`,
        {
          method: "POST",
          body: formData
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Resume upload failed.");
      }

      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { resumeUrl: responseText };
      }

      setProfile((previous) => ({
        ...previous,
        resumeUrl: data.resumeUrl || previous.resumeUrl
      }));

      setSelectedResume(null);

      const fileInput = document.getElementById("profile-resume");

      if (fileInput) {
        fileInput.value = "";
      }

      setResumeMessage("Resume uploaded successfully!");
    } catch (error) {
      console.error("Resume upload error:", error);
      setResumeMessage(error.message || "Resume upload failed.");
    } finally {
      setResumeUploading(false);
    }
  };

  const downloadResume = async () => {
    setResumeDownloading(true);

    try {
      const response = await apiFetch(
        `${API}/api/students/profile/resume`
      );

      if (!response.ok) {
        throw new Error("Unable to download resume.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "CampusConnect_Resume.pdf";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      alert(error.message || "Resume download failed.");
    } finally {
      setResumeDownloading(false);
    }
  };

  const deleteResume = async () => {
    if (!profile.resumeUrl || resumeDeleting) return;

    if (!window.confirm("Are you sure you want to permanently delete your resume?")) {
      return;
    }

    setResumeDeleting(true);
    setResumeMessage("");

    try {
      const response = await apiFetch(
        `${API}/api/students/profile/resume`,
        {
          method: "DELETE"
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || "Unable to delete resume.");
      }

      setProfile((previous) => ({
        ...previous,
        resumeUrl: ""
      }));

      setSelectedResume(null);

      const fileInput = document.getElementById("profile-resume");

      if (fileInput) {
        fileInput.value = "";
      }

      setResumeMessage("Resume deleted successfully!");
    } catch (error) {
      console.error("Resume deletion error:", error);
      setResumeMessage(error.message || "Resume deletion failed.");
    } finally {
      setResumeDeleting(false);
    }
  };

  const fetchAllApplications = async () => {
    if (!isAdmin) return;

    setApplicationLoading(true);

    try {
      const response = await apiFetch(`${API}/api/applications`);

      if (!response.ok) throw new Error("Failed to fetch all applications");

      setApplications(await response.json());
    } catch (error) {
      console.error("Admin application error:", error);
    } finally {
      setApplicationLoading(false);
    }
  };

  const updateApplicationStatus = async (id, status) => {
    if (!isAdmin) return;

    try {
      const response = await apiFetch(
        `${API}/api/applications/${id}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status })
        }
      );

      if (!response.ok) throw new Error("Failed to update application status");

      alert("Application status updated successfully!");
      await fetchAllApplications();
    } catch (error) {
      alert(error.message || "Unable to update application status.");
    }
  };

  const applyForJob = async (company) => {
    if (isAdmin || applyingCompany !== null) return;

    if (!window.confirm(`Apply for ${company.jobRole} at ${company.name}?`)) {
      return;
    }

    setApplyingCompany(company.id);

    try {
      const response = await apiFetch(`${API}/api/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: localStorage.getItem("campusUser"),
          companyName: company.name,
          jobRole: company.jobRole
        })
      });

      const responseText = await response.text();

      let result = {};

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        result = { message: responseText };
      }

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error("You have already applied for this job.");
        }

        throw new Error(
          result.message ||
          result.error ||
          responseText ||
          `Application failed. Status: ${response.status}`
        );
      }

      alert("Application submitted successfully!");
      await fetchApplications();
    } catch (error) {
      console.error("Application submission error:", error);
      alert(error.message || "Unable to submit application.");
    } finally {
      setApplyingCompany(null);
    }
  };

  const fetchPlacements = async () => {
    if (!isAdmin) return;

    try {
      const response = await apiFetch(`${API}/api/placements`);

      if (!response.ok) throw new Error("Failed to fetch placements");

      setPlacements(await response.json());
    } catch (error) {
      console.error("Placement error:", error);
    } finally {
      setPlacementLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      department: "",
      skills: "",
      cgpa: ""
    });
    setEditId(null);
    setShowForm(false);
  };

  const resetCompanyForm = () => {
    setCompanyData({
      name: "",
      location: "",
      jobRole: "",
      packageLpa: ""
    });
    setCompanyEditId(null);
    setShowCompanyForm(false);
  };

  const resetPlacementForm = () => {
    setPlacementData({
      studentName: "",
      companyName: "",
      jobRole: "",
      packageLpa: "",
      status: "Pending"
    });
    setPlacementEditId(null);
    setShowPlacementForm(false);
  };

  const handleEdit = (student) => {
    if (!isAdmin) return;

    setFormData({
      name: student.name || "",
      email: student.email || "",
      department: student.department || "",
      skills: student.skills || "",
      cgpa: String(student.cgpa ?? "")
    });

    setEditId(student.id);
    setShowForm(true);
  };

  const handleCompanyEdit = (company) => {
    if (!isAdmin) return;

    setCompanyData({
      name: company.name || "",
      location: company.location || "",
      jobRole: company.jobRole || "",
      packageLpa: String(company.packageLpa ?? "")
    });

    setCompanyEditId(company.id);
    setShowCompanyForm(true);
  };

  const handlePlacementEdit = (placement) => {
    if (!isAdmin) return;

    setPlacementData({
      studentName: placement.studentName || "",
      companyName: placement.companyName || "",
      jobRole: placement.jobRole || "",
      packageLpa: String(placement.packageLpa ?? ""),
      status: placement.status || "Pending"
    });

    setPlacementEditId(placement.id);
    setShowPlacementForm(true);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm("Delete this student?")) return;

    try {
      const response = await apiFetch(`${API}/api/students/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Delete failed");

      await fetchStudents();
      alert("Student deleted successfully!");
    } catch (error) {
      alert(error.message || "Unable to delete student.");
    }
  };

  const handleCompanyDelete = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm("Delete this company?")) return;

    try {
      const response = await apiFetch(`${API}/api/companies/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Delete failed");

      await fetchCompanies();
      alert("Company deleted successfully!");
    } catch (error) {
      alert(error.message || "Unable to delete company.");
    }
  };

  const handlePlacementDelete = async (id) => {
    if (!isAdmin) return;
    if (!window.confirm("Delete this placement?")) return;

    try {
      const response = await apiFetch(`${API}/api/placements/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Delete failed");

      await fetchPlacements();
      alert("Placement deleted successfully!");
    } catch (error) {
      alert(error.message || "Unable to delete placement.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const response = await apiFetch(
        editId ? `${API}/api/students/${editId}` : `${API}/api/students`,
        {
          method: editId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            cgpa: Number(formData.cgpa)
          })
        }
      );

      if (!response.ok) throw new Error("Save failed");

      await fetchStudents();
      resetForm();
      alert(editId ? "Student updated!" : "Student added!");
    } catch (error) {
      alert(error.message || "Unable to save student.");
    }
  };

  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const response = await apiFetch(
        companyEditId
          ? `${API}/api/companies/${companyEditId}`
          : `${API}/api/companies`,
        {
          method: companyEditId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...companyData,
            packageLpa: Number(companyData.packageLpa)
          })
        }
      );

      if (!response.ok) throw new Error("Save failed");

      await fetchCompanies();
      resetCompanyForm();
      alert(companyEditId ? "Company updated!" : "Company added!");
    } catch (error) {
      alert(error.message || "Unable to save company.");
    }
  };

  const handlePlacementSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const response = await apiFetch(
        placementEditId
          ? `${API}/api/placements/${placementEditId}`
          : `${API}/api/placements`,
        {
          method: placementEditId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...placementData,
            packageLpa: Number(placementData.packageLpa)
          })
        }
      );

      if (!response.ok) throw new Error("Save failed");

      await fetchPlacements();
      resetPlacementForm();
      alert(placementEditId ? "Placement updated!" : "Placement added!");
    } catch (error) {
      alert(error.message || "Unable to save placement.");
    }
  };
    const exportCSV = () => {
    if (!isAdmin) return;

    if (placements.length === 0) {
      alert("No placement records available to export.");
      return;
    }

    const headers = [
      "ID",
      "Student",
      "Company",
      "Job Role",
      "Package (LPA)",
      "Status"
    ];

    const rows = placements.map((placement) => [
      placement.id,
      placement.studentName,
      placement.companyName,
      placement.jobRole,
      placement.packageLpa,
      placement.status || "Pending"
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "CampusConnect_Placement_Report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const filteredStudents = students.filter((student) => {
    const search = searchTerm.toLowerCase();

    return (
      (student.name || "").toLowerCase().includes(search) ||
      (student.email || "").toLowerCase().includes(search) ||
      (student.department || "").toLowerCase().includes(search) ||
      (student.skills || "").toLowerCase().includes(search)
    );
  });

  const filteredCompanies = companies.filter((company) => {
    const search = companySearch.toLowerCase();

    return (
      (company.name || "").toLowerCase().includes(search) ||
      (company.location || "").toLowerCase().includes(search) ||
      (company.jobRole || "").toLowerCase().includes(search)
    );
  });

  const filteredPlacements = placements.filter((placement) => {
    const search = placementSearch.toLowerCase();

    const matchesSearch =
      (placement.studentName || "").toLowerCase().includes(search) ||
      (placement.companyName || "").toLowerCase().includes(search) ||
      (placement.jobRole || "").toLowerCase().includes(search);

    const matchesStatus =
      placementStatusFilter === "All" ||
      placement.status === placementStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const filteredApplications = applications.filter((application) => {
    const search = applicationSearch.toLowerCase();

    const matchesSearch =
      (application.studentName || "").toLowerCase().includes(search) ||
      (application.studentEmail || "").toLowerCase().includes(search) ||
      (application.companyName || "").toLowerCase().includes(search) ||
      (application.jobRole || "").toLowerCase().includes(search);

    const matchesStatus =
      applicationStatusFilter === "All" ||
      application.status === applicationStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const placedStudents = placements.filter(
    (placement) => placement.status === "Selected"
  ).length;

  const pendingPlacements = placements.filter(
    (placement) => placement.status === "Pending"
  ).length;

  const rejectedPlacements = placements.filter(
    (placement) => placement.status === "Rejected"
  ).length;

  const placementRate = students.length
    ? Math.round((placedStudents / students.length) * 100)
    : 0;

  const companyStats = companies.map((company) => {
    const companyPlacements = placements.filter(
      (placement) => placement.companyName === company.name
    );

    return {
      name: company.name,
      total: companyPlacements.length,
      selected: companyPlacements.filter(
        (placement) => placement.status === "Selected"
      ).length,
      pending: companyPlacements.filter(
        (placement) => placement.status === "Pending"
      ).length,
      rejected: companyPlacements.filter(
        (placement) => placement.status === "Rejected"
      ).length
    };
  });

  const totalPlacements = placements.length;

  const selectedPercent = totalPlacements
    ? (placedStudents / totalPlacements) * 100
    : 0;

  const pendingPercent = totalPlacements
    ? (pendingPlacements / totalPlacements) * 100
    : 0;

  const rejectedPercent = totalPlacements
    ? (rejectedPlacements / totalPlacements) * 100
    : 0;

  const selectedEnd = selectedPercent;
  const pendingEnd = selectedPercent + pendingPercent;

  const donutBackground = totalPlacements
    ? `conic-gradient(
        #16a36a 0% ${selectedEnd}%,
        #f0a52b ${selectedEnd}% ${pendingEnd}%,
        #e45c68 ${pendingEnd}% 100%
      )`
    : "#e9edf4";

  const maxCompanyPlacements = Math.max(
    1,
    ...companyStats.map((company) => company.total)
  );

  const recentPlacements = [...placements]
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
    .slice(0, 5);

  useEffect(() => {
    if (!isLoggedIn) return;

    setLoading(true);
    setCompanyLoading(true);

    if (isAdmin) {
      setPlacementLoading(true);
      fetchStudents();
      fetchCompanies();
      fetchPlacements();
      fetchAllApplications();
    } else {
      setStudents([]);
      setPlacements([]);
      setLoading(false);
      setPlacementLoading(false);

      fetchCompanies();
      fetchApplications();
      fetchProfile();
    }
  }, [isLoggedIn, userRole]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const sectionIds = isAdmin
      ? ["dashboard", "students", "companies", "placements", "applications", "reports"]
      : ["dashboard", "profile", "companies", "applications"];

    const handleScroll = () => {
      let currentSection = "dashboard";

      sectionIds.forEach((id) => {
        const section = document.getElementById(id);

        if (section && section.getBoundingClientRect().top <= 160) {
          currentSection = id;
        }
      });

      setActiveSection(currentSection);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isLoggedIn, userRole]);

  const handleNavigation = (section) => {
    setActiveSection(section);
  };

  if (!isLoggedIn) {
    return (
      <div className="auth-screen">
        <div className="auth-decoration">
          <div className="auth-logo">CC</div>
          <h1>CampusConnect</h1>
          <p>Your campus. Your opportunities. Your future.</p>

          <div className="auth-feature"><span>✓</span> Manage student records</div>
          <div className="auth-feature"><span>✓</span> Connect with recruiting companies</div>
          <div className="auth-feature"><span>✓</span> Track placement progress</div>

          <div className="auth-copyright">
            Campus Placement Management System
          </div>
        </div>

        <div className="auth-form-area">
          <form className="auth-card" onSubmit={handleAuth}>
            <div className="auth-mobile-logo">CC</div>
            <p className="auth-eyebrow">CAMPUS PLACEMENT PORTAL</p>

            <h2>
              {authPage === "login" ? "Welcome back!" : "Create your account"}
            </h2>

            <p className="auth-description">
              {authPage === "login"
                ? "Sign in to continue to CampusConnect."
                : "Register to start managing campus placements."}
            </p>

            {authPage === "signup" && (
              <div className="auth-field">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={authData.name}
                  onChange={(e) => setAuthData({ ...authData, name: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={authData.email}
                onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                required
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={authData.password}
                onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                required
              />
            </div>

            {authError && <div className="auth-error">{authError}</div>}

            <button type="submit" className="auth-submit" disabled={authLoading}>
              {authLoading
                ? "Please wait..."
                : authPage === "login"
                ? "Sign In"
                : "Create Account"}
            </button>

            <div className="auth-switch">
              {authPage === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setAuthPage(authPage === "login" ? "signup" : "login");
                  setAuthError("");
                }}
              >
                {authPage === "login" ? "Sign Up" : "Login"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="app">
        <aside className="sidebar">
          <h2>Campus<span>Connect</span></h2>
          <p className="menu-title">STUDENT MENU</p>

          <a className={`menu ${activeSection === "dashboard" ? "active" : ""}`} href="#dashboard" onClick={() => handleNavigation("dashboard")}>
            ▦ Dashboard
          </a>

          <a className={`menu ${activeSection === "profile" ? "active" : ""}`} href="#profile" onClick={() => handleNavigation("profile")}>
            ♙ My Profile
          </a>

          <a className={`menu ${activeSection === "companies" ? "active" : ""}`} href="#companies" onClick={() => handleNavigation("companies")}>
            ▣ Job Opportunities
          </a>

          <a className={`menu ${activeSection === "applications" ? "active" : ""}`} href="#applications" onClick={() => handleNavigation("applications")}>
            ▤ My Applications
          </a>

          <div className="sidebar-bottom">Student Portal</div>
        </aside>

        <main className="main">
          <header className="topbar" id="dashboard">
            <div>
              <h2>Student Dashboard</h2>
              <p>
                Welcome back, {localStorage.getItem("campusUser")}!
                Explore your campus opportunities.
              </p>
            </div>

            <button className="logout-btn" onClick={logout}>Logout</button>
          </header>

          <section className="stats">
            <div className="stat-card">
              <div className="stat-card-top">
                <p>Available Companies</p>
                <div className="stat-icon" style={{ color: "#7c3aed", background: "#f3eefe" }}>▦</div>
              </div>
              <h1>{companies.length}</h1>
              <span>Recruiting partners</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <p>Available Job Roles</p>
                <div className="stat-icon" style={{ color: "#2563eb", background: "#eff6ff" }}>💼</div>
              </div>
              <h1>{companies.length}</h1>
              <span>Listed opportunities</span>
            </div>
          </section>

          <section className="content-card" id="profile" style={{ marginTop: "30px" }}>
            <div className="section-heading">
              <div>
                <h2>My Profile</h2>
                <p>View and update your personal and academic details</p>
              </div>
              <button onClick={fetchProfile} disabled={profileLoading}>
                {profileLoading ? "Loading..." : "Refresh"}
              </button>
            </div>

            {profileLoading ? (
              <p>Loading profile...</p>
            ) : (
              <form className="student-form profile-form" onSubmit={saveProfile}>
                <div className="profile-field">
                  <label htmlFor="profile-name">Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={profile.name}
                    onChange={(e) => setProfile((previous) => ({
                      ...previous,
                      name: e.target.value
                    }))}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-email">Email Address</label>
                  <input
                    id="profile-email"
                    type="email"
                    placeholder="Your email address"
                    value={profile.email}
                    readOnly
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-phone">Phone Number</label>
                  <input
                    id="profile-phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-department">Department</label>
                  <input
                    id="profile-department"
                    type="text"
                    placeholder="Enter your department"
                    value={profile.department}
                    onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-cgpa">CGPA</label>
                  <input
                    id="profile-cgpa"
                    type="number"
                    placeholder="Enter your CGPA"
                    min="0"
                    max="10"
                    step="0.01"
                    value={profile.cgpa}
                    onChange={(e) => setProfile({ ...profile, cgpa: e.target.value })}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-skills">Skills</label>
                  <input
                    id="profile-skills"
                    type="text"
                    placeholder="Java, Python, React"
                    value={profile.skills}
                    onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                    required
                  />
                </div>

                <button type="submit" disabled={profileSaving}>
                  {profileSaving ? "Saving..." : "Save Profile"}
                </button>
              </form>
            )}

            <div className="content-card" style={{ marginTop: "20px", padding: "20px" }}>
              <h3>Resume Management</h3>
              <p>Upload your resume in PDF format. Maximum file size: 5 MB.</p>

              <div className="profile-field">
                <label htmlFor="profile-resume">Choose Resume (PDF)</label>
                <input
                  id="profile-resume"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    setSelectedResume(e.target.files[0] || null);
                    setResumeMessage("");
                  }}
                />
              </div>

              {selectedResume && (
                <p style={{ marginTop: "10px" }}>
                  Selected file: {selectedResume.name}
                </p>
              )}

              <div className="actions" style={{ marginTop: "15px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={uploadResume}
                  disabled={!selectedResume || resumeUploading || resumeDeleting}
                >
                  {resumeUploading
                    ? "Uploading..."
                    : profile.resumeUrl
                    ? "Replace Resume"
                    : "Upload Resume"}
                </button>

                {profile.resumeUrl && (
                  <>
                    <button
                      type="button"
                      onClick={downloadResume}
                      disabled={resumeDownloading || resumeDeleting}
                    >
                      {resumeDownloading ? "Downloading..." : "Download My Resume"}
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={deleteResume}
                      disabled={resumeDeleting || resumeUploading}
                    >
                      {resumeDeleting ? "Deleting..." : "Delete Resume"}
                    </button>
                  </>
                )}
              </div>

              {resumeMessage && (
                <p style={{
                  marginTop: "12px",
                  color: resumeMessage.includes("successfully") ? "#16a36a" : "#dc3545"
                }}>
                  {resumeMessage}
                </p>
              )}

              {profile.resumeUrl && (
                <p style={{ marginTop: "12px", color: "#16a36a" }}>
                  ✓ Resume uploaded and saved.
                </p>
              )}
            </div>
          </section>

          <section className="content-card" id="companies" style={{ marginTop: "30px" }}>
            <div className="section-heading">
              <div>
                <h2>Job Opportunities</h2>
                <p>Explore companies and available positions</p>
              </div>

              <div className="actions">
                <button onClick={fetchCompanies}>Refresh</button>
                <button onClick={testStudentSecurity}>Test Student Security</button>
              </div>
            </div>

            <div className="search-box">
              <input
                placeholder="Search companies, locations or job roles..."
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
              />
            </div>

            {companyLoading ? (
              <p>Loading opportunities...</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Location</th>
                      <th>Job Role</th>
                      <th>Package (LPA)</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCompanies.length === 0 ? (
                      <tr><td colSpan="5">No opportunities found</td></tr>
                    ) : (
                      filteredCompanies.map((company) => (
                        <tr key={company.id}>
                          <td>{company.name}</td>
                          <td>{company.location}</td>
                          <td>{company.jobRole}</td>
                          <td>{Number(company.packageLpa).toFixed(1)}</td>
                          <td>
                            <button
                              onClick={() => applyForJob(company)}
                              disabled={applyingCompany !== null}
                            >
                              {applyingCompany === company.id ? "Applying..." : "Apply Now"}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="content-card" id="applications" style={{ marginTop: "30px" }}>
            <div className="section-heading">
              <div>
                <h2>My Applications</h2>
                <p>Track your job application status and selection progress</p>
              </div>
              <button onClick={fetchApplications}>Refresh</button>
            </div>

            {applicationLoading ? (
              <p>Loading applications...</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Job Role</th>
                      <th>Application Status</th>
                      <th>Progress Tracker</th>
                      <th>Submitted On</th>
                      <th>Last Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.length === 0 ? (
                      <tr><td colSpan="6">You haven't applied for any jobs yet.</td></tr>
                    ) : (
                      applications.map((application) => (
                        <tr key={application.id}>
                          <td>{application.companyName}</td>
                          <td>{application.jobRole}</td>
                          <td>
                            <span className={`status-badge ${(application.status || "APPLIED").toLowerCase()}`}>
                              {application.status || "APPLIED"}
                            </span>
                          </td>
                          <td><ApplicationTracker status={application.status} /></td>
                          <td>{formatApplicationDate(application.submittedAt)}</td>
                          <td>{formatApplicationDate(application.statusUpdatedAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  const dashboardStats = [
    {
      title: "Total Students",
      value: students.length,
      description: "Registered students",
      icon: "♙",
      color: "#2563eb",
      background: "#eff6ff"
    },
    {
      title: "Placed Students",
      value: placedStudents,
      description: "Successfully placed",
      icon: "🎓",
      color: "#16a36a",
      background: "#e8f8ef"
    },
    {
      title: "Companies",
      value: companies.length,
      description: "Recruiting partners",
      icon: "▦",
      color: "#7c3aed",
      background: "#f3eefe"
    },
    {
      title: "Placement Rate",
      value: `${placementRate}%`,
      description: "Overall placement rate",
      icon: "↗",
      color: "#d97706",
      background: "#fff5e5"
    }
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>Campus<span>Connect</span></h2>
        <p className="menu-title">ADMIN MENU</p>

        <a className={`menu ${activeSection === "dashboard" ? "active" : ""}`} href="#dashboard" onClick={() => handleNavigation("dashboard")}>
          ▦ Dashboard
        </a>

        <a className={`menu ${activeSection === "students" ? "active" : ""}`} href="#students" onClick={() => handleNavigation("students")}>
          ♙ Students
        </a>

        <a className={`menu ${activeSection === "companies" ? "active" : ""}`} href="#companies" onClick={() => handleNavigation("companies")}>
          ▣ Companies
        </a>

        <a className={`menu ${activeSection === "placements" ? "active" : ""}`} href="#placements" onClick={() => handleNavigation("placements")}>
          ▤ Placements
        </a>

        <a className={`menu ${activeSection === "applications" ? "active" : ""}`} href="#applications" onClick={() => handleNavigation("applications")}>
          ▤ Applications
        </a>

        <a className={`menu ${activeSection === "reports" ? "active" : ""}`} href="#reports" onClick={() => handleNavigation("reports")}>
          ▥ Reports
        </a>

        <div className="sidebar-bottom">Administrator Portal</div>
      </aside>

      <main className="main">
        <header className="topbar" id="dashboard">
          <div>
            <h2>Admin Dashboard</h2>
            <p>
              Welcome back, {localStorage.getItem("campusUser")}!
              Here's your placement overview.
            </p>
          </div>
          <button className="logout-btn" onClick={logout}>Logout</button>
        </header>

        <section className="stats">
          {dashboardStats.map((stat) => (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <p>{stat.title}</p>
                <div className="stat-icon" style={{ color: stat.color, background: stat.background }}>
                  {stat.icon}
                </div>
              </div>
              <h1>{stat.value}</h1>
              <span>{stat.description}</span>
            </div>
          ))}
        </section>

        <section style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "22px",
          marginTop: "28px",
          marginBottom: "30px"
        }}>
          <div className="content-card" style={{ padding: "24px", margin: 0 }}>
            <h2 style={{ fontSize: "18px", marginBottom: "6px" }}>Placement Status</h2>
            <p style={{ color: "#8992a5", fontSize: "13px", marginTop: 0 }}>
              Distribution of placement records
            </p>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: "28px",
              padding: "20px 0"
            }}>
              <div style={{
                width: "170px",
                height: "170px",
                borderRadius: "50%",
                background: donutBackground,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                <div style={{
                  width: "112px",
                  height: "112px",
                  borderRadius: "50%",
                  background: "#fff",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <strong style={{ fontSize: "30px", color: "#202b42" }}>{totalPlacements}</strong>
                  <span style={{ fontSize: "11px", color: "#8992a5" }}>Total records</span>
                </div>
              </div>

              <div style={{ display: "grid", gap: "16px" }}>
                {[
                  { label: "Selected", count: placedStudents, color: "#16a36a", percent: selectedPercent },
                  { label: "Pending", count: pendingPlacements, color: "#f0a52b", percent: pendingPercent },
                  { label: "Rejected", count: rejectedPlacements, color: "#e45c68", percent: rejectedPercent }
                ].map((item) => (
                  <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ width: "11px", height: "11px", borderRadius: "50%", background: item.color }} />
                    <div>
                      <strong style={{ fontSize: "14px", color: "#27334a" }}>
                        {item.label}: {item.count}
                      </strong>
                      <div style={{ fontSize: "12px", color: "#8992a5" }}>
                        {item.percent.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="content-card" style={{ padding: "24px", margin: 0 }}>
            <h2 style={{ fontSize: "18px", marginBottom: "6px" }}>Company-wise Placements</h2>
            <p style={{ color: "#8992a5", fontSize: "13px", marginTop: 0 }}>
              Applications and selected candidates by company
            </p>

            {companyStats.length === 0 ? (
              <p style={{ color: "#8992a5", padding: "25px 0" }}>
                No company data available yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "20px", marginTop: "25px" }}>
                {companyStats.map((company) => (
                  <div key={company.name}>
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "10px",
                      marginBottom: "8px",
                      fontSize: "13px"
                    }}>
                      <strong style={{ color: "#27334a" }}>{company.name}</strong>
                      <span style={{ color: "#8992a5" }}>
                        {company.selected} selected / {company.total} total
                      </span>
                    </div>

                    <div style={{
                      width: "100%",
                      height: "13px",
                      background: "#edf0f5",
                      borderRadius: "20px",
                      overflow: "hidden"
                    }}>
                      <div style={{
                        width: `${(company.total / maxCompanyPlacements) * 100}%`,
                        height: "100%",
                        background: "#dce5ff",
                        borderRadius: "20px",
                        position: "relative"
                      }}>
                        <div style={{
                          width: `${company.total ? (company.selected / company.total) * 100 : 0}%`,
                          height: "100%",
                          background: "#526fe5",
                          borderRadius: "20px"
                        }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{
              display: "flex",
              gap: "18px",
              flexWrap: "wrap",
              marginTop: "25px",
              fontSize: "12px",
              color: "#8992a5"
            }}>
              <span><span style={{ color: "#526fe5" }}>●</span> Selected</span>
              <span><span style={{ color: "#dce5ff" }}>●</span> Total applications</span>
            </div>
          </div>

          <div className="content-card" style={{ padding: "24px", margin: 0 }}>
            <h2 style={{ fontSize: "18px", marginBottom: "6px" }}>Recent Placement Activity</h2>
            <p style={{ color: "#8992a5", fontSize: "13px", marginTop: 0 }}>
              Latest placement records
            </p>

            {recentPlacements.length === 0 ? (
              <p style={{ color: "#8992a5", padding: "25px 0" }}>
                No placement activity available yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: "0" }}>
                {recentPlacements.map((placement) => {
                  const status = placement.status || "Pending";

                  const statusColor =
                    status === "Selected" ? "#16a36a" :
                    status === "Rejected" ? "#e45c68" : "#d18b16";

                  const statusBackground =
                    status === "Selected" ? "#e7f7ef" :
                    status === "Rejected" ? "#fff0f1" : "#fff6e5";

                  return (
                    <div key={placement.id} style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "14px 0",
                      borderBottom: "1px solid #edf0f5"
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: "14px", color: "#27334a" }}>
                          {placement.studentName}
                        </strong>
                        <span style={{ display: "block", fontSize: "12px", color: "#8992a5", marginTop: "4px" }}>
                          {placement.companyName} · {placement.jobRole}
                        </span>
                      </div>
                      <span style={{
                        color: statusColor,
                        background: statusBackground,
                        borderRadius: "20px",
                        padding: "6px 10px",
                        fontSize: "11px",
                        fontWeight: 700,
                        whiteSpace: "nowrap"
                      }}>
                        {status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="content-card" id="students">
          <div className="section-heading">
            <div>
              <h2>Student Management</h2>
              <p>View all registered students</p>
            </div>
            <div className="actions">
              <button onClick={() => showForm ? resetForm() : setShowForm(true)}>
                {showForm ? "Close Form" : "+ Add Student"}
              </button>
              <button onClick={fetchStudents}>Refresh</button>
            </div>
          </div>

          {showForm && (
            <form className="student-form" onSubmit={handleSubmit}>
              <input placeholder="Student Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
              <input placeholder="Department" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} required />
              <input placeholder="Skills" value={formData.skills} onChange={(e) => setFormData({ ...formData, skills: e.target.value })} required />
              <input type="number" placeholder="CGPA" min="0" max="10" step="0.01" value={formData.cgpa} onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })} required />
              <button type="submit">{editId ? "Update Student" : "Save Student"}</button>
            </form>
          )}

          <div className="search-box">
            <input placeholder="Search students by name, email, department or skills..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>

          {loading ? <p>Loading students...</p> : (
            <div className="table-container">
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Email</th>
        <th>Department</th>
        <th>CGPA</th>
        <th>Skills</th>
        <th>Resume</th>
        <th>Action</th>
      </tr>
    </thead>

    <tbody>
      {filteredStudents.length === 0 ? (
        <tr>
          <td colSpan="8">No matching students found</td>
        </tr>
      ) : (
        filteredStudents.map((student) => (
          <tr key={student.id}>
            <td>{student.id}</td>
            <td>{student.name}</td>
            <td>{student.email}</td>
            <td>{student.department}</td>
            <td>{student.cgpa}</td>
            <td>{student.skills}</td>

            <td>
              {student.resumeUrl ? (
                <button onClick={() => viewStudentResume(student.id)}>
                  View Resume
                </button>
              ) : (
                "Not uploaded"
              )}
            </td>

            <td>
              <button
                className="edit-btn"
                onClick={() => handleEdit(student)}
              >
                Edit
              </button>

              <button
                className="delete-btn"
                onClick={() => handleDelete(student.id)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))
      )}
    </tbody>
  </table>
</div>
          )}
        </section>

        <section className="content-card" id="companies" style={{ marginTop: "30px" }}>
          <div className="section-heading">
            <div>
              <h2>Company Management</h2>
              <p>Manage recruiting companies and job opportunities</p>
            </div>
            <div className="actions">
              <button onClick={() => showCompanyForm ? resetCompanyForm() : setShowCompanyForm(true)}>
                {showCompanyForm ? "Close Form" : "+ Add Company"}
              </button>
              <button onClick={fetchCompanies}>Refresh</button>
            </div>
          </div>

          {showCompanyForm && (
            <form className="student-form" onSubmit={handleCompanySubmit}>
              <input placeholder="Company Name" value={companyData.name} onChange={(e) => setCompanyData({ ...companyData, name: e.target.value })} required />
              <input placeholder="Location" value={companyData.location} onChange={(e) => setCompanyData({ ...companyData, location: e.target.value })} required />
              <input placeholder="Job Role" value={companyData.jobRole} onChange={(e) => setCompanyData({ ...companyData, jobRole: e.target.value })} required />
              <input type="number" placeholder="Package (LPA)" min="0" step="0.1" value={companyData.packageLpa} onChange={(e) => setCompanyData({ ...companyData, packageLpa: e.target.value })} required />
              <button type="submit">{companyEditId ? "Update Company" : "Save Company"}</button>
            </form>
          )}

          <div className="search-box">
            <input placeholder="Search companies..." value={companySearch} onChange={(e) => setCompanySearch(e.target.value)} />
          </div>

          {companyLoading ? <p>Loading companies...</p> : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>ID</th><th>Company Name</th><th>Location</th><th>Job Role</th><th>Package (LPA)</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {filteredCompanies.length === 0 ? (
                    <tr><td colSpan="6">No companies found</td></tr>
                  ) : filteredCompanies.map((company) => (
                    <tr key={company.id}>
                      <td>{company.id}</td>
                      <td>{company.name}</td>
                      <td>{company.location}</td>
                      <td>{company.jobRole}</td>
                      <td>{Number(company.packageLpa).toFixed(1)}</td>
                      <td>
                        <button className="edit-btn" onClick={() => handleCompanyEdit(company)}>Edit</button>
                        <button className="delete-btn" onClick={() => handleCompanyDelete(company.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="content-card" id="placements" style={{ marginTop: "30px" }}>
          <div className="section-heading">
            <div>
              <h2>Placement Management</h2>
              <p>Track student placement offers and results</p>
            </div>
            <div className="actions">
              <button onClick={() => showPlacementForm ? resetPlacementForm() : setShowPlacementForm(true)}>
                {showPlacementForm ? "Close Form" : "+ Add Placement"}
              </button>
              <button onClick={fetchPlacements}>Refresh</button>
            </div>
          </div>

          {showPlacementForm && (
            <form className="student-form" onSubmit={handlePlacementSubmit}>
              <select value={placementData.studentName} onChange={(e) => setPlacementData({ ...placementData, studentName: e.target.value })} required>
                <option value="">Select Student</option>
                {students.map((student) => <option key={student.id} value={student.name}>{student.name}</option>)}
              </select>

              <select value={placementData.companyName} onChange={(e) => {
                const selected = companies.find((company) => company.name === e.target.value);
                setPlacementData({
                  ...placementData,
                  companyName: e.target.value,
                  jobRole: selected?.jobRole || "",
                  packageLpa: selected?.packageLpa ?? ""
                });
              }} required>
                <option value="">Select Company</option>
                {companies.map((company) => <option key={company.id} value={company.name}>{company.name}</option>)}
              </select>

              <input placeholder="Job Role" value={placementData.jobRole} onChange={(e) => setPlacementData({ ...placementData, jobRole: e.target.value })} required />
              <input type="number" placeholder="Package (LPA)" min="0" step="0.1" value={placementData.packageLpa} onChange={(e) => setPlacementData({ ...placementData, packageLpa: e.target.value })} required />

              <select value={placementData.status} onChange={(e) => setPlacementData({ ...placementData, status: e.target.value })}>
                <option value="Pending">Pending</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </select>

              <button type="submit">{placementEditId ? "Update Placement" : "Save Placement"}</button>
            </form>
          )}

          <div className="search-box">
            <input placeholder="Search by student, company or job role..." value={placementSearch} onChange={(e) => setPlacementSearch(e.target.value)} />
            <select value={placementStatusFilter} onChange={(e) => setPlacementStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Selected">Selected</option>
              <option value="Pending">Pending</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {placementLoading ? <p>Loading placements...</p> : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>ID</th><th>Student</th><th>Company</th><th>Job Role</th><th>Package (LPA)</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {filteredPlacements.length === 0 ? (
                    <tr><td colSpan="7">No matching placements found</td></tr>
                  ) : filteredPlacements.map((placement) => (
                    <tr key={placement.id}>
                      <td>{placement.id}</td>
                      <td>{placement.studentName}</td>
                      <td>{placement.companyName}</td>
                      <td>{placement.jobRole}</td>
                      <td>{Number(placement.packageLpa).toFixed(1)}</td>
                      <td>
                        <span className={`status-badge ${(placement.status || "Pending").toLowerCase()}`}>
                          {placement.status || "Pending"}
                        </span>
                      </td>
                      <td>
                        <button className="edit-btn" onClick={() => handlePlacementEdit(placement)}>Edit</button>
                        <button className="delete-btn" onClick={() => handlePlacementDelete(placement.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="content-card" id="applications" style={{ marginTop: "30px" }}>
          <div className="section-heading">
            <div>
              <h2>Application Management</h2>
              <p>View student applications and manage application status</p>
            </div>
            <button onClick={fetchAllApplications}>Refresh</button>
          </div>

          <div className="search-box">
            <input
              placeholder="Search student, email, company or job role..."
              value={applicationSearch}
              onChange={(e) => setApplicationSearch(e.target.value)}
            />

            <select
              value={applicationStatusFilter}
              onChange={(e) => setApplicationStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="APPLIED">Applied</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {applicationLoading ? (
            <p>Loading applications...</p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student Name</th>
                    <th>Student Email</th>
                    <th>Company</th>
                    <th>Job Role</th>
                    <th>Current Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.length === 0 ? (
                    <tr><td colSpan="7">No applications found</td></tr>
                  ) : (
                    filteredApplications.map((application) => (
                      <tr key={application.id}>
                        <td>{application.id}</td>
                        <td>{application.studentName}</td>
                        <td>{application.studentEmail}</td>
                        <td>{application.companyName}</td>
                        <td>{application.jobRole}</td>
                        <td>
                          <span className="status-badge">{application.status}</span>
                        </td>
                        <td>
                          <select
                            value={application.status || "APPLIED"}
                            onChange={(e) => updateApplicationStatus(application.id, e.target.value)}
                          >
                            <option value="APPLIED">Applied</option>
                            <option value="SHORTLISTED">Shortlisted</option>
                            <option value="SELECTED">Selected</option>
                            <option value="REJECTED">Rejected</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="content-card" id="reports" style={{ marginTop: "30px" }}>
          <div className="section-heading">
            <div>
              <h2>Placement Reports</h2>
              <p>Overview of student placement performance</p>
            </div>
            <div className="actions">
              <button onClick={exportCSV}>↓ Export CSV</button>
            </div>
          </div>

          <div className="stats">
            <div className="stat-card">
              <p>Total Placements</p>
              <h1>{placements.length}</h1>
              <span>All placement records</span>
            </div>
            <div className="stat-card">
              <p>Selected</p>
              <h1>{placedStudents}</h1>
              <span>Successfully selected</span>
            </div>
            <div className="stat-card">
              <p>Pending</p>
              <h1>{pendingPlacements}</h1>
              <span>Awaiting results</span>
            </div>
            <div className="stat-card">
              <p>Rejected</p>
              <h1>{rejectedPlacements}</h1>
              <span>Not selected</span>
            </div>
          </div>

          <h3 style={{ marginTop: "30px" }}>Company-wise Placement Report</h3>

          <div className="table-container">
            <table>
              <thead>
                <tr><th>Company</th><th>Total Applications</th><th>Selected</th><th>Pending</th><th>Rejected</th></tr>
              </thead>
              <tbody>
                {companyStats.length === 0 ? (
                  <tr><td colSpan="5">No company data available</td></tr>
                ) : companyStats.map((company, index) => (
                  <tr key={index}>
                    <td>{company.name}</td>
                    <td>{company.total}</td>
                    <td>{company.selected}</td>
                    <td>{company.pending}</td>
                    <td>{company.rejected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;