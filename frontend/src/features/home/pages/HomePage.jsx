"use client";
import React, { useRef, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import HeroSection from "../components/HeroSection";
import HomeSearchBar from "../components/HomeSearchBar";
import RoomsSection from "../components/RoomsSection";
import AmenitiesSection from "../components/AmenitiesSection";
import GallerySection from "../components/GallerySection";

const HomePage = () => {
  const [searchContext, setSearchContext] = useState({
    destination: "Hotel ROMANIA",
    checkIn: "",
    checkOut: "",
    guests: 2,
  });
  const roomsSectionRef = useRef(null);

  const handleSearch = (nextSearch) => {
    setSearchContext(nextSearch);
    if (roomsSectionRef.current) {
      roomsSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="home-page">
      <Navbar />
      <HeroSection />

      <section style={{ padding: "0 16px", marginTop: -56, position: "relative", zIndex: 3 }}>
        <HomeSearchBar defaultValues={searchContext} onSearch={handleSearch} />
      </section>

      <div ref={roomsSectionRef}>
      <RoomsSection
        nameFilter=""
        selectedFeatures={[]}
        selectedTypes={[]}
        guestFilter={searchContext.guests}
        searchContext={searchContext}
      />
      </div>
      <AmenitiesSection />
      <GallerySection />
      <Footer />
    </div>
  );
};

export default HomePage;