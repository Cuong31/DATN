const AMENITY_VI_MAP = {
  "free wi-fi": "Wi-Fi miễn phí",
  "wifi": "Wi-Fi miễn phí",
  "air conditioning": "Điều hòa",
  "flat-screen tv": "TV màn hình phẳng",
  "smart tv": "TV thông minh",
  "work desk": "Bàn làm việc",
  "mini bar": "Minibar",
  "hair dryer": "Máy sấy tóc",
  "wardrobe": "Tủ quần áo",
  "electric kettle": "Ấm đun nước",
  "private bathroom": "Phòng tắm riêng",
  "room service": "Dịch vụ phòng",
  "24/7 front desk": "Lễ tân 24/7",
  "restaurant": "Nhà hàng",
  "bar / lounge": "Quầy bar / Lounge",
  "swimming pool": "Hồ bơi",
  "spa & massage": "Spa & massage",
  "gym / fitness center": "Phòng gym / thể hình",
  "business & meeting rooms": "Phòng họp & kinh doanh",
  "high security surveillance": "An ninh giám sát cao",
  "private cinema room": "Phòng chiếu phim riêng",
  "free parking": "Bãi đỗ xe miễn phí",
  "elevator": "Thang máy",
  "currency exchange service": "Dịch vụ đổi tiền",
  "babysitting service": "Dịch vụ trông trẻ",

  // Add-on/service labels frequently shown in UI
  "bua sang buffet": "Bữa sáng buffet",
  "don tien san bay": "Đưa đón sân bay",
  "spa thu gian": "Spa thư giãn",
  "giat ui nhanh": "Giặt ủi nhanh",
  "late check-out": "Trả phòng muộn",
  "don phong uu tien": "Dọn phòng ưu tiên",
  "nang cap phong": "Nâng cấp phòng",
  "set dinner": "Set bữa tối",
  "xe dua don noi thanh": "Xe đưa đón nội thành",
  "trang tri sinh nhat": "Trang trí sinh nhật",
};

const normalizeAmenity = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const translateAmenityLabel = (name) => {
  const key = normalizeAmenity(name);
  return AMENITY_VI_MAP[key] || name;
};

export const translateAmenityList = (list = []) =>
  (Array.isArray(list) ? list : []).map((item) => translateAmenityLabel(item));

