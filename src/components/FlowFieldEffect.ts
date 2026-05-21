export interface GradientStop {
  stop: string;
  color: string;
}

export const darkGradient: GradientStop[] = [
  { stop: "0.1", color: "#ff5c33" },
  { stop: "0.2", color: "#ff66b3" },
  { stop: "0.4", color: "#ccccff" },
  { stop: "0.6", color: "#b3ffff" },
  { stop: "0.8", color: "#80ff80" },
  { stop: "0.9", color: "#ffff33" },
];

export const brightGradient: GradientStop[] = [
  { stop: "0.1", color: "#f132b8" },
  { stop: "0.2", color: "#2bff00" },
  { stop: "0.4", color: "#2d2df5" },
  { stop: "0.6", color: "#1d04f8" },
  { stop: "0.8", color: "#fc10b5" },
  { stop: "0.9", color: "#ff0909" },
];

export class FlowFieldEffect {
  #ctx: CanvasRenderingContext2D;
  #width: number;
  #height: number;
  #animationId: number | null = null;
  #mouse: { x: number; y: number };
  cellSize: number;
  lengthVariable: number;
  gradient!: CanvasGradient;
  radius: number;
  vr: number;
  lastTime: number;
  interval: number;
  timer: number;

  constructor(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    colorGradient: GradientStop[],
    mouse: { x: number; y: number }
  ) {
    this.#ctx = ctx;
    this.#ctx.lineWidth = 0.5;
    this.#width = width;
    this.#height = height;
    this.#mouse = mouse;
    this.lastTime = 0;
    this.interval = 1000 / 60;
    this.timer = 0;

    if (width < 600) {
      this.cellSize = 16;
      this.lengthVariable = 0.00008;
    } else if (width < 1000) {
      this.cellSize = 18;
      this.lengthVariable = 0.000085;
    } else if (width < 1400) {
      this.cellSize = 22;
      this.lengthVariable = 0.00009;
    } else if (width < 2000) {
      this.cellSize = 24;
      this.lengthVariable = 0.000095;
    } else if (width < 2750) {
      this.cellSize = 26;
      this.lengthVariable = 0.0001;
    } else {
      this.cellSize = 30;
      this.lengthVariable = 0.000015;
    }

    this.#createGradient(colorGradient);
    this.#ctx.strokeStyle = this.gradient;
    this.radius = 0;
    this.vr = 0.02;
  }

  #drawLine(angle: number, x: number, y: number) {
    let distance = (this.#mouse.x - x) ** 2 + (this.#mouse.y - y) ** 2;
    if (distance > 500000) distance = 500000;
    else if (distance < 50000) distance = 50000;

    const length = distance * this.lengthVariable;
    this.#ctx.beginPath();
    this.#ctx.moveTo(x, y);
    this.#ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    this.#ctx.stroke();
  }

  #createGradient(colorGradient: GradientStop[]) {
    this.gradient = this.#ctx.createLinearGradient(0, 0, this.#width, this.#height);
    colorGradient.forEach((item) => {
      this.gradient.addColorStop(parseFloat(item.stop), item.color);
    });
  }

  stop() {
    if (this.#animationId !== null) {
      cancelAnimationFrame(this.#animationId);
      this.#animationId = null;
    }
  }

  animate(timeStamp: number) {
    const deltaTime = timeStamp - this.lastTime;
    this.lastTime = timeStamp;

    if (this.timer > this.interval) {
      this.#ctx.clearRect(0, 0, this.#width, this.#height);

      this.radius += this.vr;
      if (this.radius > 4.5 || this.radius < -4.5) this.vr *= -1;

      for (let y = 0; y < this.#height; y += this.cellSize) {
        for (let x = 0; x < this.#width; x += this.cellSize) {
          const angle = (Math.cos(x * 0.015) + Math.sin(y * 0.015)) * this.radius;
          this.#drawLine(angle, x, y);
        }
      }

      this.timer = 0;
    } else {
      this.timer += deltaTime;
    }

    this.#animationId = requestAnimationFrame(this.animate.bind(this));
  }
}
