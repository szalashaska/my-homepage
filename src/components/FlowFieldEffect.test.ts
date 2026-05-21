import {
  FlowFieldEffect,
  GradientStop,
  darkGradient,
  brightGradient,
  getFlowParams,
} from "./FlowFieldEffect";

type MockGradient = { addColorStop: jest.Mock };

type MockCtx = {
  lineWidth: number;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  createLinearGradient: jest.Mock;
  beginPath: jest.Mock;
  moveTo: jest.Mock;
  lineTo: jest.Mock;
  stroke: jest.Mock;
  clearRect: jest.Mock;
};

const makeMockCtx = (): { ctx: MockCtx; gradient: MockGradient } => {
  const gradient: MockGradient = { addColorStop: jest.fn() };
  const ctx: MockCtx = {
    lineWidth: 0,
    strokeStyle: "",
    createLinearGradient: jest.fn().mockReturnValue(gradient),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    stroke: jest.fn(),
    clearRect: jest.fn(),
  };
  return { ctx, gradient };
};

const makeEffect = (
  width: number,
  height = 600,
  colorGradient: GradientStop[] = darkGradient,
  mouse = { x: 0, y: 0 }
) => {
  const { ctx, gradient } = makeMockCtx();
  const effect = new FlowFieldEffect(
    ctx as unknown as CanvasRenderingContext2D,
    width,
    height,
    colorGradient,
    mouse
  );
  return { effect, ctx, gradient };
};

describe("FlowFieldEffect", () => {
  let rafSpy: jest.SpyInstance;
  let cafSpy: jest.SpyInstance;

  beforeEach(() => {
    rafSpy = jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation(() => 42);
    cafSpy = jest
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ─── constructor ────────────────────────────────────────────────────────────

  describe("constructor", () => {
    it("sets lineWidth to 0.5", () => {
      const { ctx } = makeEffect(800);
      expect(ctx.lineWidth).toBe(0.5);
    });

    it("creates a linear gradient spanning the full canvas", () => {
      const { ctx } = makeEffect(800, 600);
      expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 0, 800, 600);
    });

    it("adds a color stop for every gradient entry in the correct order", () => {
      const colorGradient: GradientStop[] = [
        { stop: "0.1", color: "#ff0000" },
        { stop: "0.5", color: "#00ff00" },
        { stop: "0.9", color: "#0000ff" },
      ];
      const { gradient } = makeEffect(800, 600, colorGradient);
      expect(gradient.addColorStop).toHaveBeenCalledTimes(3);
      expect(gradient.addColorStop).toHaveBeenNthCalledWith(1, 0.1, "#ff0000");
      expect(gradient.addColorStop).toHaveBeenNthCalledWith(2, 0.5, "#00ff00");
      expect(gradient.addColorStop).toHaveBeenNthCalledWith(3, 0.9, "#0000ff");
    });

    it("sets strokeStyle to the created gradient", () => {
      const { ctx, gradient } = makeEffect(800);
      expect(ctx.strokeStyle).toBe(gradient);
    });

    it("initialises radius to 0 and vr to 0.02", () => {
      const { effect } = makeEffect(800);
      expect(effect.radius).toBe(0);
      expect(effect.vr).toBe(0.02);
    });

    it("initialises timer and lastTime to 0", () => {
      const { effect } = makeEffect(800);
      expect(effect.timer).toBe(0);
      expect(effect.lastTime).toBe(0);
    });

    it("sets interval to 1000/60", () => {
      const { effect } = makeEffect(800);
      expect(effect.interval).toBeCloseTo(1000 / 60);
    });

    it.each([300, 599, 600, 999, 1000, 1399, 1400, 1999, 2000, 2749, 2750, 5000])(
      "width %i → cellSize and lengthVariable match getFlowParams",
      (width) => {
        const { effect } = makeEffect(width);
        const { cellSize, lengthVariable } = getFlowParams(width);
        expect(effect.cellSize).toBe(cellSize);
        expect(effect.lengthVariable).toBe(lengthVariable);
      }
    );
  });

  // ─── getFlowParams() ────────────────────────────────────────────────────────

  describe("getFlowParams", () => {
    it("returns minimum values for widths ≤ 600", () => {
      expect(getFlowParams(0)).toEqual({ cellSize: 16, lengthVariable: 8e-5 });
      expect(getFlowParams(600)).toEqual({ cellSize: 16, lengthVariable: 8e-5 });
    });

    it("returns maximum values for widths ≥ 2750", () => {
      expect(getFlowParams(2750)).toEqual({ cellSize: 30, lengthVariable: 1e-4 });
      expect(getFlowParams(5000)).toEqual({ cellSize: 30, lengthVariable: 1e-4 });
    });

    it("cellSize is always an integer", () => {
      [300, 800, 1200, 1700, 2400].forEach((w) => {
        expect(Number.isInteger(getFlowParams(w).cellSize)).toBe(true);
      });
    });

    it("interpolates between min and max for midrange widths", () => {
      const mid = getFlowParams(1675);
      expect(mid.cellSize).toBeGreaterThan(16);
      expect(mid.cellSize).toBeLessThan(30);
      expect(mid.lengthVariable).toBeGreaterThan(8e-5);
      expect(mid.lengthVariable).toBeLessThan(1e-4);
    });
  });

  // ─── stop() ─────────────────────────────────────────────────────────────────

  describe("stop()", () => {
    it("cancels the active animation frame", () => {
      const { effect } = makeEffect(800);
      effect.timer = effect.interval + 1;
      effect.animate(0); // RAF returns 42 → #animationId = 42
      effect.stop();
      expect(cafSpy).toHaveBeenCalledWith(42);
    });

    it("does nothing when no animation is running", () => {
      const { effect } = makeEffect(800);
      effect.stop();
      expect(cafSpy).not.toHaveBeenCalled();
    });

    it("is idempotent — second call does not cancel again", () => {
      const { effect } = makeEffect(800);
      effect.timer = effect.interval + 1;
      effect.animate(0);
      effect.stop();
      effect.stop();
      expect(cafSpy).toHaveBeenCalledTimes(1);
    });
  });

  // ─── animate() ──────────────────────────────────────────────────────────────

  describe("animate()", () => {
    it("always schedules the next frame via requestAnimationFrame", () => {
      const { effect } = makeEffect(800);
      effect.animate(0);
      expect(rafSpy).toHaveBeenCalledTimes(1);
    });

    it("updates lastTime to the provided timestamp", () => {
      const { effect } = makeEffect(800);
      effect.animate(100);
      expect(effect.lastTime).toBe(100);
    });

    describe("when timer has not yet exceeded the interval", () => {
      it("accumulates deltaTime into timer", () => {
        const { effect } = makeEffect(800);
        // timer=0, interval≈16.67; calling with ts=10 adds delta=10
        effect.animate(10);
        expect(effect.timer).toBe(10);
      });

      it("does not clear the canvas or stroke", () => {
        const { ctx, effect } = makeEffect(800);
        effect.animate(10);
        expect(ctx.clearRect).not.toHaveBeenCalled();
        expect(ctx.stroke).not.toHaveBeenCalled();
      });
    });

    describe("when timer exceeds the interval", () => {
      it("clears the entire canvas", () => {
        const { ctx, effect } = makeEffect(800, 600);
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
      });

      it("opens exactly one path and strokes it once", () => {
        const { ctx, effect } = makeEffect(800, 600);
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(ctx.beginPath).toHaveBeenCalledTimes(1);
        expect(ctx.stroke).toHaveBeenCalledTimes(1);
      });

      it("draws one moveTo+lineTo per cell", () => {
        // width=32,height=32 with cellSize=16 → 2×2 = 4 cells
        const { ctx, effect } = makeEffect(32, 32);
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(ctx.moveTo).toHaveBeenCalledTimes(4);
        expect(ctx.lineTo).toHaveBeenCalledTimes(4);
      });

      it("resets timer to 0", () => {
        const { effect } = makeEffect(800);
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(effect.timer).toBe(0);
      });

      it("increments radius by vr before drawing", () => {
        const { effect } = makeEffect(800);
        const vrBefore = effect.vr;
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(effect.radius).toBeCloseTo(vrBefore);
      });
    });

    describe("radius bounce", () => {
      it("reverses vr when radius exceeds +4.5", () => {
        const { effect } = makeEffect(800);
        effect.radius = 4.49;
        effect.vr = 0.02;
        effect.timer = effect.interval + 1;
        effect.animate(0); // radius → 4.51, flips vr
        expect(effect.vr).toBe(-0.02);
      });

      it("reverses vr when radius drops below -4.5", () => {
        const { effect } = makeEffect(800);
        effect.radius = -4.49;
        effect.vr = -0.02;
        effect.timer = effect.interval + 1;
        effect.animate(0); // radius → -4.51, flips vr
        expect(effect.vr).toBe(0.02);
      });

      it("leaves vr unchanged while radius is within bounds", () => {
        const { effect } = makeEffect(800);
        effect.radius = 2;
        effect.vr = 0.02;
        effect.timer = effect.interval + 1;
        effect.animate(0);
        expect(effect.vr).toBe(0.02);
      });
    });

    describe("mouse distance clamping", () => {
      it("caps line length at the maximum when mouse is very far from a cell", () => {
        // Cell (0,0), mouse at (10000,10000): raw distance >> 500_000 → clamped
        const { ctx, effect } = makeEffect(32, 32, darkGradient, {
          x: 10000,
          y: 10000,
        });
        effect.timer = effect.interval + 1;
        effect.animate(0);

        const maxLength = 500_000 * effect.lengthVariable;
        const angle = (Math.cos(0) + Math.sin(0)) * effect.radius;
        expect(ctx.lineTo).toHaveBeenCalledWith(
          Math.cos(angle) * maxLength,
          Math.sin(angle) * maxLength
        );
      });

      it("caps line length at the minimum when mouse is exactly on a cell", () => {
        // Cell (0,0), mouse at (0,0): raw distance = 0 → clamped to 50_000
        const { ctx, effect } = makeEffect(32, 32, darkGradient, { x: 0, y: 0 });
        effect.timer = effect.interval + 1;
        effect.animate(0);

        const minLength = 50_000 * effect.lengthVariable;
        const angle = (Math.cos(0) + Math.sin(0)) * effect.radius;
        expect(ctx.lineTo).toHaveBeenCalledWith(
          Math.cos(angle) * minLength,
          Math.sin(angle) * minLength
        );
      });

      it("uses unclamped distance when mouse is within the valid range", () => {
        // Place mouse so distance to (0,0) is exactly 200_000 (no clamping)
        // sqrt(200_000) ≈ 447.2 → mouse at (447, 0): 447^2 = 199_809 ≈ 200_000
        const mouse = { x: 447, y: 0 };
        const { ctx, effect } = makeEffect(32, 32, darkGradient, mouse);
        effect.timer = effect.interval + 1;
        effect.animate(0);

        const rawDist = (mouse.x - 0) ** 2 + (mouse.y - 0) ** 2; // 199_809
        const length = rawDist * effect.lengthVariable;
        const angle = (Math.cos(0) + Math.sin(0)) * effect.radius;
        expect(ctx.lineTo).toHaveBeenCalledWith(
          Math.cos(angle) * length,
          Math.sin(angle) * length
        );
      });
    });
  });

  // ─── exported gradient constants ────────────────────────────────────────────

  describe("darkGradient", () => {
    it("has 6 stops", () => {
      expect(darkGradient).toHaveLength(6);
    });

    it("every stop value parses to a number in [0, 1]", () => {
      darkGradient.forEach(({ stop }) => {
        const val = parseFloat(stop);
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThanOrEqual(1);
      });
    });

    it("every color is a valid 6-digit hex string", () => {
      darkGradient.forEach(({ color }) => {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      });
    });
  });

  describe("brightGradient", () => {
    it("has 6 stops", () => {
      expect(brightGradient).toHaveLength(6);
    });

    it("every stop value parses to a number in [0, 1]", () => {
      brightGradient.forEach(({ stop }) => {
        const val = parseFloat(stop);
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThanOrEqual(1);
      });
    });

    it("every color is a valid 6-digit hex string", () => {
      brightGradient.forEach(({ color }) => {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      });
    });
  });

  // ─── edge cases ─────────────────────────────────────────────────────────────

  describe("edge cases", () => {
    it("accepts an empty colorGradient without throwing", () => {
      expect(() => makeEffect(800, 600, [])).not.toThrow();
    });

    it("draws nothing when canvas height is 0", () => {
      const { ctx, effect } = makeEffect(800, 0);
      effect.timer = effect.interval + 1;
      effect.animate(0);
      expect(ctx.moveTo).not.toHaveBeenCalled();
    });

    it("draws nothing when canvas width is 0", () => {
      const { ctx, effect } = makeEffect(0, 600);
      effect.timer = effect.interval + 1;
      effect.animate(0);
      expect(ctx.moveTo).not.toHaveBeenCalled();
    });

    it("renders correctly when timer accumulates across multiple frames before firing", () => {
      const { ctx, effect } = makeEffect(800);
      // Frame 1: delta=10, timer=0 → 0 not > 16.67, timer→10
      effect.animate(10);
      expect(ctx.stroke).not.toHaveBeenCalled();
      // Frame 2: delta=10, timer=10 → 10 not > 16.67, timer→20
      effect.animate(20);
      expect(ctx.stroke).not.toHaveBeenCalled();
      // Frame 3: delta=10, timer=20 → 20 > 16.67, render fires
      effect.animate(30);
      expect(ctx.stroke).toHaveBeenCalledTimes(1);
    });
  });
});
