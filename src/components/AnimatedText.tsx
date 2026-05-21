import React, { useEffect, useRef, useContext } from "react";
import ThemeContext from "../contexts/ThemeContext";
import { debounce } from "../helpers/utils";
import styled from "styled-components";
import { ParticleEffect } from "./ParticleEffect";

export const darkColor: [number, number, number] = [255, 255, 255];
export const brightColor: [number, number, number] = [0, 0, 0];

const Wrapper = styled.div`
  position: relative;
  display: none;
  @media screen and (min-width: 700px) {
    display: block;
    width: 100%;
    min-height: 30rem;
    font-size: 7rem;

    &::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: 101;
      background:
        linear-gradient(
          to bottom,
          var(--bg-clr),
          transparent 25% 75%,
          var(--bg-clr)
        ),
        linear-gradient(
          to right,
          var(--bg-clr),
          transparent 15% 85%,
          var(--bg-clr)
        );
    }
  }
`;

const AnimatedTextStyled = styled.canvas`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 100;
`;

interface AnimatedTextProps {
  text: string;
}

const AnimatedText = ({ text }: AnimatedTextProps) => {
  const animationRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRectRef = useRef({ dx: 0, dy: 0 });
  const mouseRef = useRef({ x: -200, y: -200, radius: 20000 });

  const { theme } = useContext(ThemeContext);
  const colorTheme = theme === "dark" ? darkColor : brightColor;

  const handleMouseMove = (e: React.MouseEvent) => {
    if (window.innerWidth < 700) return;
    mouseRef.current.x = e.pageX - canvasRectRef.current.dx;
    mouseRef.current.y = e.pageY - canvasRectRef.current.dy;
  };

  const handleMouseLeave = () => {
    mouseRef.current.x = -200;
    mouseRef.current.y = -200;
  };

  useEffect(() => {
    if (!canvasRef.current?.parentElement) return;
    const parent = canvasRef.current.parentElement;

    const updateCanvasCoordinates = () => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      canvasRectRef.current = {
        dx:
          window.pageXOffset === 0
            ? rect.left
            : rect.left + Math.round(window.pageXOffset),
        dy:
          window.pageYOffset === 0
            ? rect.top
            : rect.top + Math.round(window.pageYOffset),
      };
    };

    const initiateAnimation = () => {
      if (!canvasRef.current) return;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (window.innerWidth < 700) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      canvas.width = canvas.parentElement?.clientWidth ?? 0;
      canvas.height = canvas.parentElement?.clientHeight ?? 0;

      const effect = new ParticleEffect(
        ctx,
        canvas.width,
        canvas.height,
        canvas.width,
        canvas.height,
        text,
        colorTheme,
        mouseRef,
        animationRef,
      );
      effect.animate();
      updateCanvasCoordinates();
    };

    const observer = new ResizeObserver(debounce(initiateAnimation, 150));
    observer.observe(parent);

    return () => {
      observer.disconnect();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [text, colorTheme]);

  return (
    <Wrapper onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      <AnimatedTextStyled ref={canvasRef} />
    </Wrapper>
  );
};

export default AnimatedText;
