import Link from "next/link";

export default function NotFound() {
  return <main className="not-found"><p className="eyebrow dark"><span /> PAGE NOT FOUND</p><h1>This page is<br /><em>not available.</em></h1><Link className="gold-button" href="/">Return to the group homepage ↗</Link></main>;
}
