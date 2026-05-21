import { cloneElement, useEffect, useState, useRef, Children } from "react";
import type { ReactElement } from "react";
import styled from "styled-components";

interface DisplayOption {
  translate: number;
  width: number;
}

const DISPLAY_OPTIONS: DisplayOption[] = [
  { translate: 100, width: 100 },
  { translate: 75, width: 75 },
  { translate: 50, width: 50 },
  { translate: 100, width: 50 },
];

const CaruselStyled = styled.div<{ blurRightSide?: boolean }>`
  position: relative;
  width: 100%;
  overflow: hidden;
  &::after {
    content: "";
    top: 0;
    right: 0;
    position: absolute;
    width: 25%;
    height: 100%;
    z-index: 100;
    background: linear-gradient(to right, transparent, var(--bg-clr));
    display: ${(props) => (props.blurRightSide ? "block" : "none")};
  }
`;

const CaruselItemStyled = styled.div<{ $width?: string }>`
  width: ${(props) => props.$width};
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

const InnerCarusel = styled.div<{ $translate?: number }>`
  transform: translateX(-${(props) => props.$translate}%);
  white-space: nowrap;
  transition: transform 0.3s;
`;

const Indicators = styled.div`
  padding: 1rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
`;

const DotButton = styled.button<{ active?: boolean }>`
  --dot-size: 1rem;
  background-color: var(--font-clr);
  box-shadow: ${(props) =>
    props.active ? "0 0 15px 3px var(--font-clr)" : ""};
  border: none;
  border-radius: 50%;
  width: var(--dot-size);
  height: var(--dot-size);
  cursor: pointer;
  transition: all 0.3s;
  &:hover,
  &:focus {
    box-shadow: 0 0 15px var(--font-clr);
  }
`;

const NextPrevButton = styled.button<{
  visable?: boolean;
  left?: boolean;
  right?: boolean;
}>`
  --button-size: 2rem;
  display: none;
  position: absolute;
  right: ${(props) => (props.right ? "2%" : "auto")};
  left: ${(props) => (props.left ? "2%" : "auto")};
  top: 50%;
  z-index: 150;
  background-color: var(--font-clr);
  font-weight: 500;
  box-shadow: 0 0 10px var(--font-clr);
  border: none;
  border-radius: 50%;
  width: var(--button-size);
  height: var(--button-size);
  cursor: pointer;
  opacity: ${(props) => (props.visable ? 1 : 0)};

  transition: opacity 1s, transform 0.3s;
  &:hover,
  &:focus {
    transform: scale(1.1);
  }

  @media screen and (min-width: 500px) {
    display: block;
  }

  & span {
    position: absolute;
    display: block;
    width: 50%;
    height: 3px;
    background: var(--bg-clr);
    transform-origin: center ${(props) => (props.left ? "left" : "right")};
    border-radius: 30%;
  }
  & span:first-of-type {
    transform: ${(props) =>
      props.left
        ? "translate(50%, 25%) rotate(-35deg)"
        : "translate(50%, 25%) rotate(35deg)"};
  }
  & span:last-of-type {
    transform: ${(props) =>
      props.left
        ? "translate(50%, -25%) rotate(35deg)"
        : "translate(50%, -25%) rotate(-35deg)"};
  }
`;

interface CaruselItemProps {
  children: React.ReactNode;
  width?: string;
}

export const CaruselItem = ({ children, width }: CaruselItemProps) => {
  return <CaruselItemStyled $width={width}>{children}</CaruselItemStyled>;
};

interface CaruselProps {
  children: ReactElement | ReactElement[];
  displayOption?: number;
}

const Carusel = ({ children, displayOption }: CaruselProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovering, setHovering] = useState(false);
  const touchStratCoordsRef = useRef<number | null>(null);

  const childrenArray = Children.toArray(children) as ReactElement[];

  let displayVariant: DisplayOption;
  if (
    displayOption === undefined ||
    displayOption < 0 ||
    displayOption >= DISPLAY_OPTIONS.length
  ) {
    displayVariant = DISPLAY_OPTIONS[0];
  } else {
    displayVariant = DISPLAY_OPTIONS[displayOption];
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStratCoordsRef.current = e.targetTouches[0].clientX;
  };

  const updateIndex = (newIndex: number) => {
    const childrenCount = childrenArray.length;
    if (newIndex < 0) {
      newIndex = childrenCount - 1;
    } else if (newIndex >= childrenCount) {
      newIndex = 0;
    }
    setActiveIndex(newIndex);
  };

  const handleTouchEndAndSwipe = (e: React.TouchEvent) => {
    if (touchStratCoordsRef.current === null) return;
    const endCoords = e.changedTouches[0].clientX;
    const startCoords = touchStratCoordsRef.current;
    if (Math.abs(startCoords - endCoords) < 50) return;
    if (startCoords > endCoords) updateIndex(activeIndex + 1);
    else if (startCoords < endCoords) updateIndex(activeIndex - 1);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (!hovering) updateIndex(activeIndex + 1);
    }, 5000);
    return () => clearInterval(interval);
  });

  return (
    <CaruselStyled
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEndAndSwipe}
      blurRightSide={displayOption === 1}
    >
      <InnerCarusel $translate={activeIndex * displayVariant.translate}>
        {childrenArray.map((child, index) =>
          cloneElement(child as React.ReactElement<CaruselItemProps>, {
            width: `${displayVariant.width}%`,
            key: index,
          })
        )}
        {cloneElement(childrenArray[0] as React.ReactElement<CaruselItemProps>, {
          width: `${displayVariant.width}%`,
        })}
      </InnerCarusel>
      <Indicators>
        <NextPrevButton
          type="button"
          onClick={() => updateIndex(activeIndex - 1)}
          left
          aria-label="Previous project button."
          visable={hovering}
        >
          <span />
          <span />
        </NextPrevButton>
        {childrenArray.map((_, index) => (
          <DotButton
            active={index === activeIndex}
            type="button"
            onClick={() => updateIndex(index)}
            key={index}
            title={`Carusel index numer ${index + 1} button.`}
            aria-label={`Carusel index numer ${index + 1} button.`}
          />
        ))}
        <NextPrevButton
          type="button"
          onClick={() => updateIndex(activeIndex + 1)}
          right
          aria-label="Next project button."
          visable={hovering}
        >
          <span />
          <span />
        </NextPrevButton>
      </Indicators>
    </CaruselStyled>
  );
};

export default Carusel;
