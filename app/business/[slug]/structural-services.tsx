"use client";

import { useState } from "react";

type Service = { title: string; image: string };

const descriptions: Record<string, string> = {
  "Civil Engineering": "From structural planning to infrastructure design, we bring technical expertise and practical thinking to projects built to perform safely and last.",
  "Building and Construction": "We coordinate skilled professionals, materials and workmanship to deliver well-planned construction with quality, safety and attention to detail.",
  "Project Management": "We keep every moving part aligned—scope, schedules, teams and budgets—so your project progresses with clarity, control and accountability.",
  "Property Development": "We help shape property opportunities into purposeful developments, combining planning, feasibility and delivery with long-term value in mind.",
  "Site Assessment and Consultation": "Before work begins, we assess site conditions, identify constraints and clarify project needs—giving you a stronger basis for confident decisions."
};

export default function StructuralServices({ services }: { services: Service[] }) {
  const [openService, setOpenService] = useState<string | null>(null);

  return (
    <div className="structural-service-list">
      {services.map((service, index) => {
        const isOpen = openService === service.title;
        return (
          <button
            className={`structural-flip-card${isOpen ? " is-flipped" : ""}`}
            type="button"
            key={service.title}
            aria-expanded={isOpen}
            aria-label={`${service.title}: ${isOpen ? "show photo" : "read service details"}`}
            onClick={() => setOpenService(isOpen ? null : service.title)}
          >
            <span className="structural-flip-inner">
              <span className="structural-flip-face structural-flip-front">
                <img src={service.image} alt="" loading={index > 1 ? "lazy" : "eager"} />
                <span className="structural-service-overlay">
                  <span className="structural-service-number">{String(index + 1).padStart(2, "0")} / 05</span>
                  <span className="structural-service-name">{service.title}</span>
                  <span className="structural-service-hint">CLICK TO EXPLORE <b>↗</b></span>
                </span>
              </span>
              <span className="structural-flip-face structural-flip-back">
                <span className="structural-service-number">STRUCTURAL / {String(index + 1).padStart(2, "0")}</span>
                <span className="structural-service-back-title">{service.title}</span>
                <span className="structural-service-description">{descriptions[service.title] ?? "Professional expertise, careful planning and a clear focus on quality at every stage."}</span>
                <span className="structural-service-hint">CLICK TO RETURN TO PHOTO <b>↶</b></span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
