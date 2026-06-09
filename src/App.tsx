/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Study } from "./pages/Study";
import { Practice } from "./pages/Practice";
import { CurrentAffairs } from "./pages/CurrentAffairs";
import { Login } from "./pages/Login";
import { AdminDashboard } from "./pages/AdminDashboard";
import { useState } from "react";
import { ExamType, Language } from "./types";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

export default function App() {
  const [selectedExam, setSelectedExam] = useState<ExamType>("Group 1");
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("English");

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout 
                  selectedExam={selectedExam} 
                  onExamChange={setSelectedExam}
                  selectedLanguage={selectedLanguage}
                  onLanguageChange={setSelectedLanguage}
                >
                  <Routes>
                    <Route path="/" element={<Dashboard selectedExam={selectedExam} selectedLanguage={selectedLanguage} />} />
                    <Route path="/study/:topicId?" element={<Study selectedExam={selectedExam} selectedLanguage={selectedLanguage} onLanguageChange={setSelectedLanguage} />} />
                    <Route path="/practice/:topicId?" element={<Practice selectedExam={selectedExam} selectedLanguage={selectedLanguage} />} />
                    <Route path="/current-affairs" element={<CurrentAffairs selectedExam={selectedExam} selectedLanguage={selectedLanguage} />} />
                    <Route 
                      path="/admin" 
                      element={
                        <ProtectedRoute requireAdmin>
                          <AdminDashboard />
                        </ProtectedRoute>
                      } 
                    />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

