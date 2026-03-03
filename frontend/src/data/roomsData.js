// src/data/roomsData.js

export const rooms = [
  {
    id: 1,
    name: "Phòng tiêu chuẩn",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["1 giường Queen", "Hướng thành phố", "Dành cho 2 người lớn"],
    image: "/images/standardroom1.jpg",
    price: 40,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "8.4/10 Rất tốt",
    reviewsCount: "247 đánh giá",
    guests: "2 người lớn",
    nights: 1,
    amenitiesLeft: ["Điều hòa", "Hướng thành phố", "Bàn làm việc"],
    amenitiesRight: ["Wi-Fi miễn phí", "Thang máy", "Lễ tân 24/7"],
    reviews: [
      { author: "Anna 9.0/10", text: "Ấm cúng và sạch sẽ, rất hợp cho các cặp đôi." },
      { author: "Tom 8.8/10", text: "Giá tốt, vị trí tuyệt vời!" }
    ]
  },

  {
    id: 2,
    name: "Phòng Superior",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["1 giường Queen", "Hướng cửa sổ", "Dành cho 2 người lớn"],
    image: "/images/superiorroom1.jpg",
    price: 55,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "8.8/10 Xuất sắc",
    reviewsCount: "189 đánh giá",
    guests: "2 người lớn",
    nights: 1,
    amenitiesLeft: ["Hướng cửa sổ", "TV thông minh 43 inch", "Minibar"],
    amenitiesRight: ["Wi-Fi miễn phí", "Thang máy", "Khu làm việc"],
    reviews: [
      { author: "Linh 9.4/10", text: "Phòng rộng rãi và hiện đại." },
      { author: "Chris 9.0/10", text: "Giá trị rất tốt so với mức giá." }
    ]
  },

  {
    id: 3,
    name: "Phòng Deluxe",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["1 giường King", "Phòng rộng hơn", "Tối đa 3 người lớn + 1 trẻ em"],
    image: "/images/deluxeroom1.jpg",
    price: 75,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.1/10 Xuất sắc",
    reviewsCount: "331 đánh giá",
    guests: "3 người lớn, 1 trẻ em",
    nights: 1,
    amenitiesLeft: ["Bố trí rộng rãi", "Minibar", "Bàn làm việc"],
    amenitiesRight: ["Wi-Fi miễn phí", "Quyền sử dụng phòng gym", "Dịch vụ phòng"],
    reviews: [
      { author: "Mia 10/10", text: "Rất thoải mái và thư giãn." },
      { author: "Duc 9.5/10", text: "Phòng sạch sẽ và yên tĩnh." }
    ]
  },

  {
    id: 4,
    name: "Phòng Deluxe Twin",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["2 giường Twin", "Dành cho 2 người lớn + 1 trẻ em", "Phòng rộng rãi"],
    image: "/images/deluxetwinroom1.jpg",
    price: 78,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.0/10 Xuất sắc",
    reviewsCount: "205 đánh giá",
    guests: "2 người lớn, 1 trẻ em",
    nights: 1,
    amenitiesLeft: ["Phòng rộng", "Chăn ga cao cấp", "Điều hòa"],
    amenitiesRight: ["Wi-Fi miễn phí", "TV thông minh", "Dịch vụ phòng"],
    reviews: [
      { author: "Jenny 9.2/10", text: "Rất phù hợp cho bạn bè hoặc đồng nghiệp." },
      { author: "Phong 9.0/10", text: "Yên tĩnh và thoải mái." }
    ]
  },

  {
    id: 5,
    name: "Phòng Gia đình",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["Giường King + sofa giường", "Tối đa 3 người lớn + 2 trẻ em", "Phù hợp gia đình"],
    image: "/images/familyroom1.jpg",
    price: 95,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "8.7/10 Rất tốt",
    reviewsCount: "154 đánh giá",
    guests: "3 người lớn, 2 trẻ em",
    nights: 1,
    amenitiesLeft: ["Khu vực tiếp khách", "Bàn làm việc", "Điều hòa"],
    amenitiesRight: ["Wi-Fi miễn phí", "Dịch vụ giặt ủi", "Thang máy"],
    reviews: [
      { author: "Nam 8.8/10", text: "Rất phù hợp cho chuyến đi gia đình." },
      { author: "Lisa 9.0/10", text: "Rộng rãi và tiện lợi." }
    ]
  },

  {
    id: 6,
    name: "Phòng Executive",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Room",
    stars: 4,
    tags: ["1 giường King", "Phù hợp công tác", "Tối đa 2 người lớn + 1 trẻ em"],
    image: "/images/executiveroom1.jpg",
    price: 110,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.2/10 Xuất sắc",
    reviewsCount: "289 đánh giá",
    guests: "2 người lớn, 1 trẻ em",
    nights: 1,
    amenitiesLeft: ["Bàn làm việc lớn", "Chăn ga cao cấp", "Bộ trà/cà phê"],
    amenitiesRight: ["Wi-Fi miễn phí", "Quyền sử dụng phòng gym", "Dịch vụ phòng"],
    reviews: [
      { author: "Emma 10/10", text: "Hoàn hảo cho chuyến công tác." },
      { author: "Tuan 9.0/10", text: "Yên tĩnh, sạch sẽ, chuyên nghiệp." }
    ]
  },

  {
    id: 7,
    name: "Suite Junior",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Suite",
    stars: 5,
    tags: ["Khu sinh hoạt bán riêng", "Ban công riêng", "Tối đa 3 khách"],
    image: "/images/suiteroom1.jpg",
    price: 125,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.4/10 Tuyệt vời",
    reviewsCount: "352 đánh giá",
    guests: "3 khách",
    nights: 1,
    amenitiesLeft: ["Ban công riêng", "Khu sinh hoạt", "Minibar"],
    amenitiesRight: ["Wi-Fi miễn phí", "Phòng gym", "Dịch vụ 24/7"],
    reviews: [
      { author: "Ryan 9.8/10", text: "Sang trọng với mức giá tốt." },
      { author: "Mai 9.6/10", text: "Phòng và nhân viên tuyệt vời." }
    ]
  },

  {
    id: 8,
    name: "Phòng Suite",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Suite",
    stars: 5,
    tags: ["Phòng khách riêng", "Suite rộng rãi", "Tối đa 3 khách"],
    image: "/images/suiteroom2.jpg",
    price: 140,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.6/10 Tuyệt vời",
    reviewsCount: "188 đánh giá",
    guests: "3 khách",
    nights: 1,
    amenitiesLeft: ["Phòng khách", "Quầy bar cao cấp", "Sofa thoải mái"],
    amenitiesRight: ["Wi-Fi miễn phí", "Dịch vụ phòng", "Quyền vào sảnh riêng"],
    reviews: [
      { author: "Ngoc 10/10", text: "Rất rộng rãi và sang trọng." },
      { author: "Alex 9.7/10", text: "Rất phù hợp cho kỳ nghỉ dài ngày." }
    ]
  },

  {
    id: 9,
    name: "Suite Tổng thống",
    area: "Khách sạn ROMANIA, Bucharest",
    type: "Suite",
    stars: 5,
    tags: ["Suite tầng cao", "Tối đa 2 người lớn + 2 trẻ em", "Dịch vụ VIP"],
    image: "/images/presidentsuite1.jpg",
    price: 220,

    hotelName: "Khách sạn ROMANIA, Bucharest",
    ratingText: "9.8/10 Tuyệt vời",
    reviewsCount: "132 đánh giá",
    guests: "2 người lớn, 2 trẻ em",
    nights: 1,
    amenitiesLeft: ["Sảnh riêng", "Khu sinh hoạt rộng rãi", "Sofa cao cấp"],
    amenitiesRight: ["Dịch vụ VIP", "Bồn jacuzzi", "Quản gia 24/7"],
    reviews: [
      { author: "Hannah 10/10", text: "Một trong những suite tốt nhất tôi từng ở!" },
      { author: "Long 9.9/10", text: "Cao cấp, tinh tế, khó quên." }
    ]
  }
];

// Helper: get room by id
export function getRoomById(id) {
  return rooms.find((room) => String(room.id) === String(id));
}
