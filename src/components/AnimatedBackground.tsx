import { useCallback, useContext, useEffect, useRef } from "react";
import styled from "styled-components";
import ThemeContext from "../contexts/ThemeContext";

interface GradientStop {
  stop: string;
  color: string;
}

const darkGradient: GradientStop[] = [
  { stop: "0.1", color: "#ff5c33" },
  { stop: "0.2", color: "#ff66b3" },
  { stop: "0.4", color: "#ccccff" },
  { stop: "0.6", color: "#b3ffff" },
  { stop: "0.8", color: "#80ff80" },
  { stop: "0.9", color: "#ffff33" },
];

const brightGradient: GradientStop[] = [
  { stop: "0.1", color: "#f132b8" },
  { stop: "0.2", color: "#2bff00" },
  { stop: "0.4", color: "#2d2df5" },
  { stop: "0.6", color: "#1d04f8" },
  { stop: "0.8", color: "#fc10b5" },
  { stop: "0.9", color: "#ff0909" },
];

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
  const animationRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  const { theme } = useContext(ThemeContext);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      mouseRef.current.x = e.x;
      mouseRef.current.y = e.y;
    },
    []
  );

  const colorGradient = theme === "dark" ? darkGradient : brightGradient;

  const initiateAnimation = useCallback(() => {
    if (!canvasRef.current) return;
    if (animationRef.current) cancelAnimationFrame(animationRef.current);

    class FlowFieldEffect {
      #ctx: CanvasRenderingContext2D;
      #width: number;
      #height: number;
      cellSize: number;
      lengthVariable: number;
      gradient!: CanvasGradient;
      radius: number;
      vr: number;
      lastTime: number;
      interval: number;
      timer: number;
      angle: number;

      constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
        this.#ctx = ctx;
        this.#ctx.lineWidth = 0.5;
        this.#width = width;
        this.#height = height;
        this.lastTime = 0;
        this.interval = 1000 / 60;
        this.timer = 0;
        this.angle = 0;

        if (width < 600) {
          this.cellSize = 16;
          this.lengthVariable = 0.00008;
        } else if (600 <= width && width < 1000) {
          this.cellSize = 18;
          this.lengthVariable = 0.000085;
        } else if (1000 <= width && width < 1400) {
          this.cellSize = 22;
          this.lengthVariable = 0.00009;
        } else if (1400 <= width && width < 2000) {
          this.cellSize = 24;
          this.lengthVariable = 0.000095;
        } else if (2000 <= width && width < 2750) {
          this.cellSize = 26;
          this.lengthVariable = 0.0001;
        } else {
          this.cellSize = 30;
          this.lengthVariable = 0.000015;
        }

        this.#createGradient();
        this.#ctx.strokeStyle = this.gradient;
        this.radius = 0;
        this.vr = 0.02;
      }

      #drawLine(angle: number, x: number, y: number) {
        let positionX = x;
        let positionY = y;
        let dx = mouseRef.current.x - positionX;
        let dy = mouseRef.current.y - positionY;
        let distance = dx * dx + dy * dy;
        if (distance > 500000) {
          distance = 500000;
        } else if (distance < 50000) {
          distance = 50000;
        }
        const length = distance * this.lengthVariable;
        this.#ctx.beginPath();
        this.#ctx.moveTo(x, y);
        this.#ctx.lineTo(
          x + Math.cos(angle) * length,
          y + Math.sin(angle) * length
        );
        this.#ctx.stroke();
      }

      #createGradient() {
        this.gradient = this.#ctx.createLinearGradient(
          0,
          0,
          this.#width,
          this.#height
        );
        colorGradient.forEach((item) => {
          this.gradient.addColorStop(parseFloat(item.stop), item.color);
        });
      }

      animate(timeStamp: number) {
        const deltaTime = timeStamp - this.lastTime;
        this.lastTime = timeStamp;
        this.angle += 0.1;

        if (this.timer > this.interval) {
          this.#ctx.clearRect(0, 0, this.#width, this.#height);

          this.radius += this.vr;
          if (this.radius > 4.5 || this.radius < -4.5) {
            this.vr *= -1;
          }
          for (let y = 0; y < this.#height; y += this.cellSize) {
            for (let x = 0; x < this.#width; x += this.cellSize) {
              const angle =
                (Math.cos(x * 0.015) + Math.sin(y * 0.015)) * this.radius;
              this.#drawLine(angle, x, y);
            }
          }

          this.timer = 0;
        } else {
          this.timer += deltaTime;
        }

        animationRef.current = requestAnimationFrame(this.animate.bind(this));
      }
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    canvas.width = canvas.parentElement?.clientWidth ?? 0;
    canvas.height = canvas.parentElement?.clientHeight ?? 0;

    const flowField = new FlowFieldEffect(ctx, canvas.width, canvas.height);
    flowField.animate(0);
  }, [colorGradient]);

  useEffect(() => {
    let observer: ResizeObserver | undefined;
    if (canvasRef.current?.parentElement) {
      observer = new ResizeObserver(initiateAnimation);
      observer.observe(canvasRef.current.parentElement);
      return () => {
        observer?.disconnect();
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
      };
    }
  }, [initiateAnimation]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [handleMouseMove]);

  return (
    <>
      <FadeoutContainer darkTheme={theme === "dark"} />
      <AnimatedBackgroundStyled ref={canvasRef} />
    </>
  );
};

export default AnimatedBackground;
