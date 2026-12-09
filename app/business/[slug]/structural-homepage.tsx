"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { serviceImage } from "@/lib/service-images";

type Props = {
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  whatsappNumber?: string;
};

const stages = [
  ["01", "Understand your project", "We listen to your ideas, visit the site and understand what you want to achieve."],
  ["02", "Prepare the plan", "We work out what needs to be done, how much it will cost and how long it should take."],
  ["03", "Manage the work", "We coordinate the workers, materials and construction to keep everything on track."],
  ["04", "Complete your project", "We check the finished work, attend to any outstanding details and hand over the completed project."]
];

const questions = [
  ["What types of projects do you undertake?", "Our work spans civil engineering, building and construction, project management, property development and site assessment."],
  ["Can you join a project at an early stage?", "Yes. We can support early site assessment and planning, as well as project coordination, delivery and handover."],
  ["Do you work on residential and commercial projects?", "We consider residential, commercial and mixed-use developments according to the brief, site conditions and delivery requirements."],
  ["How do I discuss a project?", "Contact our team through the project consultation link. A short description of the project and its location is a useful place to begin."]
];

const images = {
  tower: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2200&q=88",
  interior: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1800&q=88",
  site: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=88",
  detail: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1800&q=88"
};

export default function StructuralHomepage({ name, descriptor, summary, services, whatsappNumber }: Props) {
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const attemptPlayback = () => {
      if (document.visibilityState !== "visible") return;
      const playback = video.play();
      if (playback && typeof playback.catch === "function") playback.catch(() => {});
    };

    video.addEventListener("loadeddata", attemptPlayback);
    video.addEventListener("canplay", attemptPlayback);
    document.addEventListener("visibilitychange", attemptPlayback);
    window.addEventListener("pageshow", attemptPlayback);
    window.addEventListener("pointerdown", attemptPlayback, { passive: true });
    attemptPlayback();

    return () => {
      video.removeEventListener("loadeddata", attemptPlayback);
      video.removeEventListener("canplay", attemptPlayback);
      document.removeEventListener("visibilitychange", attemptPlayback);
      window.removeEventListener("pageshow", attemptPlayback);
      window.removeEventListener("pointerdown", attemptPlayback);
    };
  }, []);
  const contact = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent("Hello, I would like to discuss a project with STRUCTURAL. Please guide me on the next steps.")}`
    : "#contact";

  return (
    <main className="structural-studio structural-rebuild" id="home">
      <header className="sr-nav">
        <Link href="/business/structural" className="sr-brand" aria-label="YOU & I Structural home">
          <span className="sr-monogram">Y<span>&</span>I</span>
          <span className="sr-brand-rule" />
          <span className="sr-brand-name">STRUCTURAL<small>ENGINEERING · CONSTRUCTION</small></span>
        </Link>
        <nav aria-label="Main navigation" className="sr-links">
          <a href="#studio">ABOUT</a><a href="#projects">EXPERTISE</a><a href="#approach">APPROACH</a><Link href="/business/structural/support">CUSTOMER SUPPORT</Link>
        </nav>
        <a className="sr-nav-cta" href="#contact">START A PROJECT <span>↗</span></a>
        <details className="sr-menu"><summary aria-label="Open navigation"><i/><i/></summary><nav><a href="#studio">About</a><a href="#projects">Expertise</a><a href="#approach">Approach</a><a href="#contact">Contact</a><Link href="/business/structural/support">Customer Support</Link><Link href="/">Group Home</Link></nav></details>
      </header>

      <section className="sr-hero">
        <div className="sr-hero-video" aria-hidden="true">
          <video ref={heroVideoRef} className="sr-video-main" autoPlay muted loop playsInline preload="auto" controls={false} disablePictureInPicture controlsList="nodownload noplaybackrate noremoteplayback" aria-hidden="true">
            <source src="/structural/hero.mp4" type="video/mp4" />
          </video>
        </div>
        <div className="sr-hero-overlay" />
        <div className="sr-hero-copy">
          <p className="sr-eyebrow">STRUCTURAL <span>—</span> ENGINEERING · CONSTRUCTION · DEVELOPMENT</p>
          <h1>We build<br/><em>beyond expectations.</em></h1>
          <p className="sr-hero-intro">From strong foundations to landmark developments, we engineer, build and manage projects with precision — creating structures made to perform and built to last.</p>
          <div className="sr-hero-actions"><a href="#projects" className="sr-button sr-button-solid">DISCOVER OUR EXPERTISE <span>↗</span></a><a href="#contact" className="sr-play-link"><span>↗</span> DISCUSS A PROJECT</a></div>
        </div>
        <div className="sr-hero-meta"><span>ENGINEERING / DEVELOPMENT / DELIVERY</span><span>01 — 04 <i/></span></div>
      </section>

      <section className="sr-intro" id="studio">
        <div className="sr-intro-label"><span>01 / THE STUDIO</span><span>THOUGHTFUL BY DESIGN</span></div>
        <div className="sr-intro-main"><p className="sr-overline">ENGINEERING WITH PURPOSE</p><h2>Every great structure<br/>begins with <em>a clear vision.</em></h2></div>
        <div className="sr-intro-aside"><p>At Structural, we believe exceptional construction begins long before the first foundation is laid. It begins with careful planning, sound engineering principles and a clear understanding of what every project is intended to achieve. Our approach brings together civil engineering, building and construction, project management and property development to guide projects from initial assessment through planning and execution to completion. With a commitment to structural integrity, safety, quality and precision, we focus on creating developments that are thoughtfully conceived, professionally executed and built to stand the test of time.</p><a href="#approach">OUR APPROACH <span>↗</span></a></div>
      </section>

      <section className="sr-perspective-image" aria-label="Architectural perspective">
        <img src={images.tower} alt="Black and white upward perspective of contemporary city skyscrapers" loading="lazy" />
      </section>

      <section className="sr-expertise sr-expertise-feature" id="projects">
        <div className="sr-expertise-feature-heading">
          <p className="sr-overline">02 / OUR EXPERTISE</p>
          <h2>Expertise<br/><em>with purpose.</em></h2>
          <p>From the first assessment of a site to the final details of delivery, our five connected service areas bring technical understanding, considered planning and disciplined execution to every project.</p>
          <a href={contact} target="_blank" rel="noreferrer">TALK TO OUR TEAM <span>↗</span></a>
        </div>
        <div className="sr-expertise-grid">
          {services.map((service, index) => {
            const displayName = service === "Building and Construction" ? "Building & Construction" : service === "Site Assessment and Consultation" ? "Site Assessment & Consultation" : service;
            const descriptions: Record<string, string> = {
              "Civil Engineering": "Engineering design and civil works shaped around safety, function and long-term performance.",
              "Building and Construction": "Coordinated construction, skilled workmanship and quality control from groundwork to completion.",
              "Project Management": "Clear oversight of scope, schedules, budgets, consultants and contractors throughout delivery.",
              "Property Development": "Turning property opportunities into considered, viable developments with lasting value.",
              "Site Assessment and Consultation": "On-site review of land, conditions and constraints to guide sound project decisions."
            };
            return <Link className="sr-expertise-card" href={`/business/structural/services/${service.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} key={service}>
              <img src={serviceImage("structural", service)} alt={`${displayName} — Structural`} loading="lazy" />
              <span className="sr-expertise-card-shade" />
              <span className="sr-expertise-card-index">0{index + 1} / 05</span>
              <span className="sr-expertise-card-copy"><strong>{displayName}</strong><span>{descriptions[service]}</span><em>EXPLORE SERVICE <b>↗</b></em></span>
            </Link>;
          })}
        </div>
      </section>

      <section className="sr-image-strip" aria-label="Architecture and construction imagery">
        <div><img src={images.interior} alt="Minimal contemporary architectural building" /><span>01 / FORM &amp; SPACE</span></div>
        <div><img src={images.site} alt="Architectural construction and structural planning" /><span>02 / SITE &amp; STRUCTURE</span></div>
        <div><img src={images.detail} alt="Contemporary architectural detail" /><span>03 / MATERIAL &amp; DETAIL</span></div>
      </section>

      <section className="sr-approach" id="approach">
        <div className="sr-approach-heading"><p className="sr-overline">03 / HOW WE WORK</p><h2>Your project,<br/>guided from <em>start to finish.</em></h2><p>We work with you at every stage, from the first site visit to the day your project is completed.</p></div>
        <div className="sr-stages">{stages.map(([number, title, description]) => <article key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div><b>↗</b></article>)}</div>
      </section>

      <section className="sr-quote">
        <p className="sr-overline">THE STANDARD WE SET</p>
        <blockquote>“The quality of a project is found in the thought behind every decision.”</blockquote>
        <span>STRUCTURAL</span>
      </section>

      <section className="sr-faq">
        <div><p className="sr-overline">05 / GOOD TO KNOW</p><h2>Before we<br/><em>get started.</em></h2><p>Some useful answers to help you take the next step.</p></div>
        <div className="sr-faq-list">{questions.map(([question, answer], index) => <details key={question}><summary><span>0{index + 1}</span>{question}<b>+</b></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="sr-contact" id="contact">
        <div className="sr-contact-image" />
        <div className="sr-contact-content"><p className="sr-overline">06 / YOUR NEXT PROJECT</p><h2>Let's build<br/><em>something that lasts.</em></h2><p>Planning to build, develop a property or improve an existing site? Our team can help you plan, manage and complete your project.</p><a className="sr-button sr-button-light" href={contact} target="_blank" rel="noreferrer">DISCUSS YOUR PROJECT <span>↗</span></a></div>
        <div className="sr-contact-foot"><span>STRUCTURAL</span><span>{descriptor}</span><span>CIVIL ENGINEERING · BUILDING &amp; CONSTRUCTION · PROJECT MANAGEMENT · PROPERTY DEVELOPMENT · SITE ASSESSMENT</span></div>
      </section>

      <footer className="sr-footer"><Link href="/" className="sr-footer-logo">YOU <i>&amp;</i> I <small>STRUCTURAL</small></Link><div><a href="#studio">ABOUT</a><a href="#projects">PROJECTS</a><a href="#expertise">EXPERTISE</a><a href="#contact">CONTACT</a><Link href="/">GROUP HOME ↗</Link></div><span>© {new Date().getFullYear()} STRUCTURAL</span></footer>
    </main>
  );
}
