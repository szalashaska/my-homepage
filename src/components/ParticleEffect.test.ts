import { ParticleEffect } from "./ParticleEffect";

type MockCtx = {
  font: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  textAlign: string;
  textBaseline: string;
  lineWidth: number;
  fillText: jest.Mock;
  getImageData: jest.Mock;
  clearRect: jest.Mock;
  beginPath: jest.Mock;
  arc: jest.Mock;
  fill: jest.Mock;
  moveTo: jest.Mock;
  lineTo: jest.Mock;
  stroke: jest.Mock;
};

const makeMockCtx = (): MockCtx => ({
  font: "",
  fillStyle: "",
  strokeStyle: "",
  textAlign: "",
  textBaseline: "",
  lineWidth: 0,
  fillText: jest.fn(),
  getImageData: jest.fn().mockReturnValue({
    width: 0,
    height: 0,
    data: new Uint8ClampedArray(0),
  }),
  clearRect: jest.fn(),
  beginPath: jest.fn(),
  arc: jest.fn(),
  fill: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  stroke: jest.fn(),
});

// Creates an ImageData-like object with alpha=255 at the given pixel coordinates.
const makeImageData = (
  w: number,
  h: number,
  pixels: [number, number][]
): { width: number; height: number; data: Uint8ClampedArray } => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (const [x, y] of pixels) {
    data[y * 4 * w + x * 4 + 3] = 255;
  }
  return { width: w, height: h, data };
};

interface MakeEffectOptions {
  width?: number;
  height?: number;
  canvasWidth?: number;
  canvasHeight?: number;
  text?: string;
  colorTheme?: [number, number, number];
  mousePos?: { x: number; y: number; radius: number };
  pixels?: [number, number][];
}

const makeEffect = ({
  width = 800,
  height = 600,
  canvasWidth = 800,
  canvasHeight = 600,
  text = "Hi",
  colorTheme = [100, 150, 200] as [number, number, number],
  // Far-away mouse with tiny radius — no repulsion during tests.
  mousePos = { x: -9999, y: -9999, radius: 1 },
  pixels = [],
}: MakeEffectOptions = {}) => {
  const ctx = makeMockCtx();
  ctx.getImageData.mockReturnValue(makeImageData(width, height, pixels));
  const mouseRef = { current: mousePos };
  const animationRef: { current: number | null } = { current: null };
  const effect = new ParticleEffect(
    ctx as unknown as CanvasRenderingContext2D,
    width,
    height,
    canvasWidth,
    canvasHeight,
    text,
    colorTheme,
    mouseRef,
    animationRef
  );
  return { effect, ctx, mouseRef, animationRef };
};

// Small canvas whose scanned region (y 30%–70%, gap=10) yields at most two
// predictable pixel positions: PIXEL_A=(0,6) and PIXEL_B=(10,6).
//   y values scanned: floor(20*0.3)=6 … floor(20*0.7)=14, step 10 → y=6 only
//   x values scanned: 0, 10 (step 10, width=20)
const CANVAS_W = 20;
const CANVAS_H = 20;
const PIXEL_A: [number, number] = [0, 6];
const PIXEL_B: [number, number] = [10, 6];

describe("ParticleEffect", () => {
  let rafSpy: jest.SpyInstance;

  beforeEach(() => {
    rafSpy = jest
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation(() => 42);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ─── constructor ────────────────────────────────────────────────────────────

  describe("constructor", () => {
    describe("font size breakpoints", () => {
      it.each([
        [300, "bold 1em Verdana"],
        [349, "bold 1em Verdana"],
        [350, "bold 4.5rem Verdana"],
        [400, "bold 4.5rem Verdana"],
        [599, "bold 4.5rem Verdana"],
        [600, "bold 7rem Verdana"],
        [800, "bold 7rem Verdana"],
      ])("width %i → ctx.font = '%s'", (width, expectedFont) => {
        const { ctx } = makeEffect({ width });
        expect(ctx.font).toBe(expectedFont);
      });
    });

    it("sets fillStyle to 'white' before calling fillText", () => {
      const ctx = makeMockCtx();
      ctx.getImageData.mockReturnValue(makeImageData(100, 100, []));
      let fillStyleWhenDrawing = "";
      ctx.fillText.mockImplementation(() => {
        fillStyleWhenDrawing = ctx.fillStyle as string;
      });

      new ParticleEffect(
        ctx as unknown as CanvasRenderingContext2D,
        100,
        100,
        100,
        100,
        "Test",
        [0, 0, 0],
        { current: { x: 0, y: 0, radius: 1 } },
        { current: null }
      );

      expect(fillStyleWhenDrawing).toBe("white");
    });

    it("sets textAlign to 'center'", () => {
      const { ctx } = makeEffect();
      expect(ctx.textAlign).toBe("center");
    });

    it("sets textBaseline to 'middle'", () => {
      const { ctx } = makeEffect();
      expect(ctx.textBaseline).toBe("middle");
    });

    it("calls fillText with the text centered at (width/2, height/2)", () => {
      const { ctx } = makeEffect({ width: 800, height: 600, text: "Hello" });
      expect(ctx.fillText).toHaveBeenCalledWith("Hello", 400, 300);
    });

    it("calls getImageData with (0, 0, width, height)", () => {
      const { ctx } = makeEffect({ width: 800, height: 600 });
      expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, 800, 600);
    });

    it("does not throw when getImageData returns empty pixel data", () => {
      expect(() => makeEffect({ pixels: [] })).not.toThrow();
    });

    it("does not throw for a zero-size canvas", () => {
      expect(() =>
        makeEffect({ width: 0, height: 0, canvasWidth: 0, canvasHeight: 0 })
      ).not.toThrow();
    });

    it("skips pixels with alpha ≤ 128 during init", () => {
      const ctx = makeMockCtx();
      // Only pixel (0,6) has alpha=128, which is NOT > 128 — no particle created.
      const data = new Uint8ClampedArray(CANVAS_W * CANVAS_H * 4);
      data[6 * 4 * CANVAS_W + 0 * 4 + 3] = 128;
      ctx.getImageData.mockReturnValue({ width: CANVAS_W, height: CANVAS_H, data });

      const effect = new ParticleEffect(
        ctx as unknown as CanvasRenderingContext2D,
        CANVAS_W,
        CANVAS_H,
        CANVAS_W,
        CANVAS_H,
        "X",
        [0, 0, 0],
        { current: { x: -9999, y: -9999, radius: 1 } },
        { current: null }
      );
      effect.animate();
      expect(ctx.arc).not.toHaveBeenCalled();
    });

    it("creates a particle for every pixel with alpha > 128", () => {
      const { effect, ctx } = makeEffect({
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
        pixels: [PIXEL_A, PIXEL_B],
      });
      effect.animate();
      expect(ctx.arc).toHaveBeenCalledTimes(2);
    });
  });

  // ─── animate() ──────────────────────────────────────────────────────────────

  describe("animate()", () => {
    it("clears the full canvas", () => {
      const { effect, ctx } = makeEffect({ canvasWidth: 800, canvasHeight: 600 });
      effect.animate();
      expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
    });

    it("schedules the next animation frame via requestAnimationFrame", () => {
      const { effect } = makeEffect();
      effect.animate();
      expect(rafSpy).toHaveBeenCalledTimes(1);
    });

    it("stores the RAF id in animationRef.current", () => {
      const { effect, animationRef } = makeEffect();
      effect.animate();
      expect(animationRef.current).toBe(42);
    });

    it("can be called multiple times without throwing", () => {
      const { effect } = makeEffect({
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
        pixels: [PIXEL_A, PIXEL_B],
      });
      expect(() => {
        effect.animate();
        effect.animate();
        effect.animate();
      }).not.toThrow();
    });

    describe("particle rendering — single-particle canvas (no connect() side effects)", () => {
      const singleParticle = () =>
        makeEffect({
          width: CANVAS_W,
          height: CANVAS_H,
          canvasWidth: CANVAS_W,
          canvasHeight: CANVAS_H,
          pixels: [PIXEL_A],
        });

      it("calls beginPath() exactly once for the batched fill draw", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.beginPath).toHaveBeenCalledTimes(1);
      });

      it("calls fill() exactly once per frame", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.fill).toHaveBeenCalledTimes(1);
      });

      it("calls arc() once per particle", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.arc).toHaveBeenCalledTimes(1);
      });

      it("calls moveTo() once per particle (subpath start for arc)", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.moveTo).toHaveBeenCalledTimes(1);
      });

      it("draws each particle with size=3, full circle (0 → 2π)", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.arc).toHaveBeenCalledWith(
          expect.any(Number),
          expect.any(Number),
          3,
          0,
          Math.PI * 2
        );
      });

      it("does not stroke any lines when there is only one particle", () => {
        const { effect, ctx } = singleParticle();
        effect.animate();
        expect(ctx.stroke).not.toHaveBeenCalled();
      });
    });

    it("sets fillStyle to the rgb colorTheme string before drawing particles", () => {
      const colorTheme: [number, number, number] = [255, 128, 64];
      const { effect, ctx } = makeEffect({
        colorTheme,
        pixels: [PIXEL_A],
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
      });
      effect.animate();
      expect(ctx.fillStyle).toBe("rgb(255,128,64)");
    });

    it("draws no arcs and no strokes when there are no particles", () => {
      const { effect, ctx } = makeEffect({ pixels: [] });
      effect.animate();
      expect(ctx.arc).not.toHaveBeenCalled();
      expect(ctx.stroke).not.toHaveBeenCalled();
    });
  });

  // ─── connect() — exercised via animate() ────────────────────────────────────

  describe("connect() — via animate()", () => {
    // Math.random → 0 places every particle's initial x/y at 0, so two particles
    // created from PIXEL_A and PIXEL_B both start at (0,0): distance² = 0,
    // which is inside the threshold for any breakpoint.
    const twoParticlesAtOrigin = () => {
      jest.spyOn(Math, "random").mockReturnValue(0);
      return makeEffect({
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
        pixels: [PIXEL_A, PIXEL_B],
      });
    };

    it("strokes a line between two particles within threshold distance", () => {
      const { effect, ctx } = twoParticlesAtOrigin();
      effect.animate();
      expect(ctx.stroke).toHaveBeenCalledTimes(1);
    });

    it("calls lineTo once for the connecting segment", () => {
      const { effect, ctx } = twoParticlesAtOrigin();
      effect.animate();
      expect(ctx.lineTo).toHaveBeenCalledTimes(1);
    });

    it("sets lineWidth to 1 for each segment", () => {
      const { effect, ctx } = twoParticlesAtOrigin();
      effect.animate();
      expect(ctx.lineWidth).toBe(1);
    });

    it("uses rgba colorTheme for strokeStyle with opacity proportional to distance", () => {
      const colorTheme: [number, number, number] = [10, 20, 30];
      jest.spyOn(Math, "random").mockReturnValue(0);
      const { effect, ctx } = makeEffect({
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
        colorTheme,
        pixels: [PIXEL_A, PIXEL_B],
      });
      effect.animate();
      // Particles move slightly during update(), so opacity is close to 1 but not exact.
      expect(ctx.strokeStyle).toMatch(/^rgba\(10,20,30,0\.9\d*\)$/);
    });

    it("draws no lines when there are no particles", () => {
      const { effect, ctx } = makeEffect({ pixels: [] });
      effect.animate();
      expect(ctx.stroke).not.toHaveBeenCalled();
    });

    it("draws no lines when there is only one particle", () => {
      const { effect, ctx } = makeEffect({
        width: CANVAS_W,
        height: CANVAS_H,
        canvasWidth: CANVAS_W,
        canvasHeight: CANVAS_H,
        pixels: [PIXEL_A],
      });
      effect.animate();
      expect(ctx.stroke).not.toHaveBeenCalled();
    });

    it("opens a new path per segment (beginPath before each moveTo/lineTo)", () => {
      // 1 arc batch beginPath + 1 connect beginPath = 2 total
      const { effect, ctx } = twoParticlesAtOrigin();
      effect.animate();
      expect(ctx.beginPath).toHaveBeenCalledTimes(2);
    });
  });
});
