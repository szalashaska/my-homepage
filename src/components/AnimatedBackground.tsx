import { useCallback, useContext, useEffect, useRef } from "react";
import styled from "styled-components";
import ThemeContext from "../contexts/ThemeContext";
import { debounce } from "../helpers/utils";
import { brightGradient, darkGradient, FlowFieldEffect } from "./FlowFieldEffect";

const AnimatedBackgroundStyled = styled.canvas`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
`;

const FadeoutContainer = styled.div<{ darkTheme?: boolean }>`
  position: absolute;
  z-index: 2;
  inset: 0;
  background: linear-gradient(
    to bottom,
    var(--bg-clr),
    transparent ${(props) => (props.darkTheme ? "25% 75%" : "5% 95%")},
    var(--bg-clr)
  );
`;

const AnimatedBackground = () => {
  const flowFieldRef = useRef<FlowFieldEffect | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  const { theme } = useContext(ThemeContext);
  const colorGradient = theme === "dark" ? darkGradient : brightGradient;

  const initiateAnimation = useCallback(() => {
    if (!canvasRef.current) return;

    flowFieldRef.current?.stop();

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = canvas.parentElement?.clientWidth ?? 0;
    canvas.height = canvas.parentElement?.clientHeight ?? 0;

    const flowField = new FlowFieldEffect(
      ctx,
      canvas.width,
      canvas.height,
      colorGradient,
      mouseRef.current
    );
    flowFieldRef.current = flowField;
    flowField.animate(0);
  }, [colorGradient]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = e.x;
      mouseRef.current.y = e.y;
    };

    let observer: ResizeObserver | undefined;
    if (canvasRef.current?.parentElement) {
      observer = new ResizeObserver(debounce(initiateAnimation, 150));
      observer.observe(canvasRef.current.parentElement);
    }

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      observer?.disconnect();
      flowFieldRef.current?.stop();
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [initiateAnimation]);

  return (
    <>
      <FadeoutContainer darkTheme={theme === "dark"} />
      <AnimatedBackgroundStyled ref={canvasRef} />
    </>
  );
};

export default AnimatedBackground;
