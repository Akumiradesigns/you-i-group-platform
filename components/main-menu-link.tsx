"use client";

import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  children: ReactNode;
};

export default function MainMenuLink({ children, ...props }: Props) {
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    // Clear the current in-app navigation state and replace this history entry
    // so returning to the group homepage never replays a stale business page.
    window.location.replace("/");
  }

  return <a href="/" onClick={goHome} {...props}>{children}</a>;
}
