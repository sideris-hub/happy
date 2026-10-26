import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(DrawSVGPlugin);

const strokes = (group: string) => gsap.utils.toArray<SVGPathElement>(`#${group} path[id^=Stroke]`).reverse();

const stemGroup1 = ['#Stem2_1_', '#Stem3_1_', '#Stem4_1_', '#Stem5a_1_', '#Stem5b_1_', '#Stem6_1_', '#Stem7a_1_', '#Stem7b_1_', '#Stem7c_1_', '#Stem8_1_'];
const stemGroup2 = ['#Stem17_1_', '#Stem18_1_', '#Stem19_1_', '#Stem20a_1_', '#Stem20b_1_', '#Stem21_1_', '#Stem22a_1_', '#Stem22b_1_', '#Stem22c_1_', '#Stem23_1_'];
const stemGroup3 = ['#Stem10_1_', '#Stem11_1_', '#Stem12a_1_', '#Stem12b_1_'];
const stemGroup4 = ['#Stem26_1_', '#Stem27_1_', '#Stem28a_1_', '#Stem28b_1_'];
const stemGroup5 = ['#Stem13a_1_', '#Stem13b_1_', '#Stem13c_1_'];
const stemGroup6 = ['#Stem29a_1_', '#Stem29b_1_', '#Stem29c_1_'];
const stemVarsFrom = { drawSVG: '0% 0%', autoAlpha: 1 };
const stemVarsTo = { drawSVG: '0% 100%', duration: 2, stagger: 0.5 };

const leafGroup1 = ['#Leaf2_1_', '#Leaf17_1_'];
const leafGroup2 = ['#Leaf4_1_', '#Leaf5a_1_', '#Leaf5b_1_'];
const leafGroup3 = ['#Leaf19_1_', '#Leaf20a_1_', '#Leaf20b_1_'];
const leafGroup4 = ['#Leaf11_1_', '#Leaf12a_1_', '#Leaf12b_1_'];
const leafGroup5 = ['#Leaf27_1_', '#Leaf28a_1_', '#Leaf28b_1_'];
const leafGroup6 = ['#Leaf13a_1_', '#Leaf13b_1_', '#Leaf13c_1_'];
const leafGroup7 = ['#Leaf29a_1_', '#Leaf29b_1_', '#Leaf29c_1_'];

const budGroup1 = ['#Bud3_1_', '#Bud6_1_'];
const budGroup2 = ['#Bud18_1_', '#Bud21_1_'];
const budGroup3 = ['#Bud7a_1_', '#Bud7b_1_', '#Bud7c_1_', '#Bud8_1_'];
const budGroup4 = ['#Bud22a_1_', '#Bud22b_1_', '#Bud22c_1_', '#Bud23_1_'];
const budGroup5 = ['#Bud10_1_', '#Bud26_1_'];

const grow = (origins: string[]) => ({ autoAlpha: 1, scale: 0, transformOrigin: gsap.utils.wrap(origins) });

export function buildFlowerTimeline() {
  const strokesLeftBottom = strokes('LeftBottomGroup_1_');
  const strokesLeftTop = strokes('LeftTopGroup_1_');
  const strokesRightBottom = strokes('RightBottomGroup_1_');
  const strokesRightTop = strokes('RightTopGroup_1_');

  return gsap.timeline()
    .set('#Footer_group_1_', { autoAlpha: 1 })
    .fromTo(['#Stem16_1_', '#Stem1_1_'], { drawSVG: '0% 0%' }, { duration: 1.5, drawSVG: '0% 100%' }, 'start')
    .fromTo('#BaseGroup16_1_ path', { autoAlpha: 1, scale: 0, transformOrigin: '-10% 130%' }, { duration: 1, scale: 1 }, 1.2)
    .fromTo('#PinkFlowerGroup16_1_', { autoAlpha: 1, scale: 0, transformOrigin: '35% 110%' }, { duration: 2, scale: 1 }, 'flower1-=0.55')
    .fromTo('#BaseGroup1_1_ path', { autoAlpha: 1, scale: 0, transformOrigin: '90% 130%' }, { duration: 1, scale: 1 }, 1.2)
    .fromTo('#PinkFlowerGroup1_1_', { autoAlpha: 1, scale: 0, transformOrigin: '65% 110%' }, { duration: 2, scale: 1 }, 'flower1-=0.55')
    .fromTo(['#Stem9_1_', '#Stem25_1_'], { drawSVG: '0% 0%', autoAlpha: 1 }, { duration: 2, drawSVG: '0% 100%' }, 'flower1+=0.5')
    .fromTo('#BaseGroup9_1_ path', { autoAlpha: 1, scale: 0, transformOrigin: '-10% 130%' }, { duration: 1, scale: 1 }, 'flower2-=0.5')
    .fromTo('#PinkFlowerGroup9_1_', { autoAlpha: 1, scale: 0, transformOrigin: '5% 110%' }, { duration: 2, scale: 1 }, 'flower2')
    .fromTo('#BaseGroup25_1_ path', { autoAlpha: 1, scale: 0, transformOrigin: '105% 130%' }, { duration: 1, scale: 1 }, 'flower2-=0.5')
    .fromTo('#PinkFlowerGroup25_1_', { autoAlpha: 1, scale: 0, transformOrigin: '95% 110%' }, { duration: 2, scale: 1 }, 'flower2')

    .fromTo(stemGroup1, stemVarsFrom, stemVarsTo, 'start+=0.1')
    .fromTo(stemGroup2, stemVarsFrom, stemVarsTo, 'start+=0.1')
    .fromTo(stemGroup3, stemVarsFrom, stemVarsTo, 'flower2-=1.5')
    .fromTo(stemGroup4, stemVarsFrom, stemVarsTo, 'flower2-=1.5')
    .fromTo(stemGroup5, stemVarsFrom, stemVarsTo, 'flower3-=1')
    .fromTo(stemGroup6, stemVarsFrom, stemVarsTo, 'flower3-=1')

    .fromTo(leafGroup1, grow(['80% 45%', '20% 45%']), { duration: 2, scale: 1 }, 'flower1-=1')
    .fromTo(leafGroup2, grow(['80% 25%', '60% 35%', '70% 75%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower1')
    .fromTo(leafGroup3, grow(['20% 25%', '40% 35%', '30% 75%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower1')
    .fromTo(leafGroup4, grow(['90% 70%', '100% 100%', '0% 90%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower2')
    .fromTo(leafGroup5, grow(['10% 70%', '0% 100%', '100% 90%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower2')
    .fromTo(leafGroup6, grow(['0% 90%', '10% 50%', '70% 60%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower3')
    .fromTo(leafGroup7, grow(['100% 90%', '90% 50%', '30% 60%']), { duration: 2, stagger: 0.5, scale: 1 }, 'flower3')

    .fromTo(budGroup1, grow(['220% -10%', '55% 100%']), { duration: 2, scale: 1, stagger: 2.75 }, 'flower1-=0.75')
    .fromTo(budGroup2, grow(['-120% -10%', '45% 100%']), { duration: 2, scale: 1, stagger: 2.75 }, 'flower1-=0.75')
    .fromTo(budGroup3, grow(['10% 110%', '0% 100%', '0% 100%', '80% 100%']), { duration: 2, scale: 1, stagger: 0.5 }, 'flower2')
    .fromTo(budGroup4, grow(['90% 110%', '100% 100%', '100% 100%', '20% 100%']), { duration: 2, scale: 1, stagger: 0.5 }, 'flower2')
    .fromTo(budGroup5, grow(['-50% 120%', '150% 120%']), { duration: 2, scale: 1 }, 'flower2-=0.5')

    .fromTo(strokesLeftBottom, stemVarsFrom, { drawSVG: '0% 100%', duration: 2, stagger: 1 }, 1)
    .fromTo(strokesRightBottom, stemVarsFrom, { drawSVG: '0% 100%', duration: 2, stagger: 1 }, 1)
    .fromTo(strokesLeftTop, stemVarsFrom, { drawSVG: '0% 100%', duration: 2, stagger: 1 }, 'flower1+=0.5')
    .fromTo(strokesRightTop, stemVarsFrom, { drawSVG: '0% 100%', duration: 2, stagger: 1 }, 'flower1+=0.5')

    .fromTo('#Dots_1_', { autoAlpha: 0 }, { duration: 6, autoAlpha: 1, ease: 'expo.out' }, 'flower3+=1')
    .fromTo('#Dots_1_', { scale: 0, transformOrigin: '50% 50%' }, { duration: 5, scale: 1, ease: 'expo.out' }, 'flower3');
}
