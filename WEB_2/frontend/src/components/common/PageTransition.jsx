import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./PageTransition.css";

/**
 * PageTransition – wraps page content with a smooth fade+slide animation
 * on every route change. Works for both user and admin pages.
 */
function PageTransition({ children }) {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [transitionStage, setTransitionStage] = useState("page-enter");
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (location.pathname !== displayLocation.pathname) {
      // Start exit animation
      setTransitionStage("page-exit");

      // After exit animation, swap content and start enter
      timeoutRef.current = setTimeout(() => {
        setDisplayLocation(location);
        setTransitionStage("page-enter");
        
        // Clear the enter animation class after it finishes (320ms) to prevent it from trapping position: fixed
        setTimeout(() => setTransitionStage(""), 350);
      }, 280);
    } else if (transitionStage === "page-enter") {
      // Clear the enter animation class on initial mount
      timeoutRef.current = setTimeout(() => setTransitionStage(""), 350);
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [location, displayLocation]);

  return (
    <div className={`page-transition-wrapper ${transitionStage}`}>
      {children}
    </div>
  );
}

export default PageTransition;
