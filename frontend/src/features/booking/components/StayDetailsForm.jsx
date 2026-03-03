"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { formatRoomPrice } from "../../../lib/utils/pricing";

const StayDetailsForm = () => {
  const router = useRouter();

  const goToReview = () => {
    router.push("/review"); // sang trang Review
  };

  return (
    <div className="stay-form">
      {/* Guest Info */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thông tin khách</h3>

        <div className="stay-info-row">
          <span>Họ và tên:</span>
          <strong>Cuong</strong>
        </div>

        <div className="stay-info-row">
          <span>Email:</span>
          <strong>example@gmail.com</strong>
        </div>

        <div className="stay-info-row">
          <span>Số điện thoại:</span>
          <strong>+84 123 123 123</strong>
        </div>
      </section>

      {/* Room Info */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thông tin phòng</h3>

        <div className="stay-info-row">
          <span>Phòng:</span>
          <strong>Phòng tiêu chuẩn</strong>
        </div>

        <div className="stay-info-row">
          <span>Số khách:</span>
          <strong>2 người lớn</strong>
        </div>

        <div className="stay-info-row">
          <span>Bữa sáng:</span>
          <strong>Bao gồm</strong>
        </div>
      </section>

      {/* Check-in/out */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thời gian lưu trú</h3>

        <div className="stay-info-row">
          <span>Nhận phòng:</span>
          <strong>Tue, 11 November 2025</strong>
        </div>

        <div className="stay-info-row">
          <span>Trả phòng:</span>
          <strong>Wed, 12 November 2025</strong>
        </div>
      </section>

      {/* Special request */}
      <section className="stay-block">
        <h3 className="stay-block-title">Yêu cầu đặc biệt</h3>

        <div className="stay-info-row">
          <strong>Không có</strong>
        </div>
      </section>

      {/* Total */}
      <div className="stay-total">
        <span>Tổng cộng:</span>
        <strong>{formatRoomPrice(11, "USD")}</strong>
      </div>

      {/* Continue button */}
      <button className="stay-continue-btn" onClick={goToReview}>
        Tiếp tục thanh toán
      </button>
    </div>
  );
};

export default StayDetailsForm;
