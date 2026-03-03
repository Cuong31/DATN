import React from "react";
import Link from "next/link";
import LoginForm from "../components/LoginForm";

const LoginPage = () => {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card-title">Hotel ROMANIA</h1>
        <LoginForm showSignupLink />
      </div>
    </div>
  );
};

export default LoginPage;
