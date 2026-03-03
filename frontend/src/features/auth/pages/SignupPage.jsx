import React from "react";
import SignupForm from "../components/SignupForm";

const SignupPage = () => {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card-title">Hotel ROMANIA</h1>
        <SignupForm />
      </div>
    </div>
  );
};

export default SignupPage;
