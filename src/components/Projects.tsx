import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { Column, Heading2, Section } from "../GlobalStyles";
import Card from "./Card";
import useInView from "../hooks/useInView";
import AnimatedText from "./AnimatedText";
import Carusel, { CaruselItem } from "./Carusel";
import { projectCards } from "../helpers/cardsData";
import TypedText from "./TypedText";

const ProjectsStyled = styled(Section)`
  flex-direction: column-reverse;
  @media screen and (min-width: 900px) {
    flex-direction: row;
  }
`;

const Projects = () => {
  const { inView, ref: myRef } = useInView();
  const caruselContainerRef = useRef<HTMLDivElement>(null);
  const [caruselWidth, setCaruselWidth] = useState<number | undefined>(
    undefined
  );

  const updateCaruselWidth = () => {
    if (!caruselContainerRef.current) return;
    setCaruselWidth(caruselContainerRef.current.clientWidth);
  };

  useEffect(() => {
    if (caruselContainerRef.current) {
      const observer = new ResizeObserver(updateCaruselWidth);
      observer.observe(caruselContainerRef.current);
      return () => observer.disconnect();
    }
  }, []);

  return (
    <ProjectsStyled id="projects" ref={myRef as React.RefObject<HTMLElement>}>
      <Column
        inView={inView}
        ref={caruselContainerRef as React.RefObject<HTMLDivElement>}
      >
        <Heading2 mb="2rem">Some of my recent projects</Heading2>
        <Carusel displayOption={caruselWidth !== undefined && caruselWidth < 500 ? 0 : 1}>
          {projectCards.map((card) => (
            <CaruselItem key={card.id}>
              <Card key={card.id} cardData={card} />
            </CaruselItem>
          ))}
        </Carusel>
      </Column>

      <Column inView={true}>
        {inView && <AnimatedText text={"Projects"} aria-label="Projects" />}
        <TypedText text={"Projects."} inView={inView} />
      </Column>
    </ProjectsStyled>
  );
};

export default Projects;
