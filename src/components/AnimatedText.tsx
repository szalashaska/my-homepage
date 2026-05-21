import React, { useEffect, useRef, useCallback, useContext } from "react";
import ThemeContext from "../contexts/ThemeContext";
import { debounce } from "../helpers/utils";
import styled from "styled-components";

const darkColor: [number, number, number] = [255, 255, 255];
const brightColor: [number, number, number] = [0, 0, 0];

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

  const initiateAnimation = useCallback(() => {
    if (!canvasRef.current) return;
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (window.innerWidth < 700) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

    canvas.width = canvas.parentElement?.clientWidth ?? 0;
    canvas.height = canvas.parentElement?.clientHeight ?? 0;
    const width = canvas.width;
    const height = canvas.height;

    class Particle {
      x: number;
      y: number;
      size: number;
      baseX: number;
      baseY: number;
      density: number;

      constructor(baseX: number, baseY: number) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.size = 3;
        this.baseX = baseX;
        this.baseY = baseY;
        this.density = Math.random() * 40 + 5;
      }

      draw() {
        ctx.fillStyle = `rgb(${colorTheme[0]}, ${colorTheme[1]}, ${colorTheme[2]}`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      }

      update() {
        let dx = mouseRef.current.x - this.x;
        let dy = mouseRef.current.y - this.y;
        let distance = dx * dx + dy * dy;
        let forceDirectionX = (dx * 30) / distance;
        let forceDirectionY = (dy * 30) / distance;
        let maxDistance = mouseRef.current.radius;
        let force = (maxDistance - distance) / maxDistance;
        let directionX = forceDirectionX * force * this.density;
        let directionY = forceDirectionY * force * this.density;
        let returnSpeed = 25;

        if (distance < mouseRef.current.radius) {
          this.x -= directionX;
          this.y -= directionY;
        } else {
          if (this.x !== this.baseX) {
            dx = this.x - this.baseX;
            this.x -= dx / returnSpeed;
          }
          if (this.y !== this.baseY) {
            dy = this.y - this.baseY;
            this.y -= dy / returnSpeed;
          }
        }
      }
    }

    class ParticleEffect {
      ctx: CanvasRenderingContext2D;
      canvasWidth: number;
      canvasHeight: number;
      gap: number;
      particleArray: Particle[];
      fontSize: string;
      thresholdConnectionDistance: number;
      textCoords: ImageData;

      constructor(
        ctx: CanvasRenderingContext2D,
        width: number,
        height: number,
        canvasWidth: number,
        canvasHeight: number,
      ) {
        this.ctx = ctx;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.gap = 10;
        this.particleArray = [];

        if (width < 350) {
          this.fontSize = "1em";
          this.thresholdConnectionDistance = 400;
        } else if (350 <= width && width < 600) {
          this.thresholdConnectionDistance = 500;
          this.fontSize = "4.5rem";
        } else {
          this.thresholdConnectionDistance = 700;
          this.fontSize = "7rem";
        }

        this.ctx.font = `bold ${this.fontSize} Verdana`;
        this.ctx.fillStyle = "white";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(text, width / 2, height / 2);

        this.textCoords = this.ctx.getImageData(0, 0, width, height);
        this.init();
      }

      init() {
        this.particleArray = [];
        for (
          let y = Math.floor(this.textCoords.height * 0.3),
            y2 = Math.floor(this.textCoords.height * 0.7);
          y < y2;
          y += this.gap
        ) {
          for (let x = 0, x2 = this.textCoords.width; x < x2; x += this.gap) {
            if (
              this.textCoords.data[y * 4 * this.textCoords.width + x * 4 + 3] >
              128
            ) {
              this.particleArray.push(new Particle(x, y));
            }
          }
        }
      }

      connect() {
        let oppacityValue: number;
        for (let a = 0; a < this.particleArray.length; a++) {
          for (let b = a; b < this.particleArray.length; b++) {
            let dx = this.particleArray[a].x - this.particleArray[b].x;
            let dy = this.particleArray[a].y - this.particleArray[b].y;
            let distance = dx * dx + dy * dy;

            if (distance < this.thresholdConnectionDistance) {
              oppacityValue = 1 - distance / this.thresholdConnectionDistance;
              this.ctx.strokeStyle = `rgba(${colorTheme[0]}, ${colorTheme[1]}, ${colorTheme[2]}, ${oppacityValue})`;
              this.ctx.lineWidth = 1;
              this.ctx.beginPath();
              this.ctx.moveTo(this.particleArray[a].x, this.particleArray[a].y);
              this.ctx.lineTo(this.particleArray[b].x, this.particleArray[b].y);
              this.ctx.stroke();
            }
          }
        }
      }

      animate() {
        this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
        for (let i = 0; i < this.particleArray.length; i++) {
          this.particleArray[i].draw();
          this.particleArray[i].update();
        }
        this.connect();
        animationRef.current = requestAnimationFrame(this.animate.bind(this));
      }
    }

    const particles = new ParticleEffect(
      ctx,
      width,
      height,
      canvas.width,
      canvas.height,
    );
    particles.animate();
    updateCanvasCoordinates();
  }, [text, colorTheme]);

  const updateCanvasCoordinates = () => {
    if (!canvasRef.current) return;
    const boundingRect = canvasRef.current.getBoundingClientRect();
    const x =
      window.pageXOffset === 0
        ? boundingRect.left
        : boundingRect.left + Math.round(window.pageXOffset);
    const y =
      window.pageYOffset === 0
        ? boundingRect.top
        : boundingRect.top + Math.round(window.pageYOffset);
    canvasRectRef.current = { dx: x, dy: y };
  };

  useEffect(() => {
    let observer: ResizeObserver | undefined;
    if (canvasRef.current?.parentElement) {
      observer = new ResizeObserver(debounce(initiateAnimation, 150));
      observer.observe(canvasRef.current.parentElement);
      return () => {
        observer?.disconnect();
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
      };
    }
  }, [initiateAnimation]);

  return (
    <Wrapper onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      <AnimatedTextStyled ref={canvasRef} />
    </Wrapper>
  );
};

export default AnimatedText;
