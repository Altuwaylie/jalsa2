/* واجهة «تذكرها» — البطاقات المرسومة، وعرضها وحدة وحدة، ولوحة الترتيب */
(function () {
  const J = window.Jalsa, h = J.h;

  /* الرسمات على مربع 48×48. كل جزء: حرف الشكل، حرف اللون، ثم الأرقام.
   * الشكل: c دائرة، e بيضاوي، r مستطيل، p مسار مقفل، l خط، s خط عريض، a قوس عريض، d نقطة بدون حد، n دائرة فاضية
   * اللون: r أحمر، g أخضر، y ذهبي، b نيلي، o خشبي، p بنفسجي، w عاجي، k غامق */
  const ART = {
    cat: 'pyM10 7l9 7h10l9-7v20a14 14 0 01-28 0z|dk18,24,2|dk30,24,2|prM22 29h4l-2 3z|lkM3 27l9 2M3 34l9-1M45 27l-9 2M45 34l-9-1',
    dog: 'ew24,26,13,15|eo10,21,5,11,12|eo38,21,5,11,-12|dk19,23,2|dk29,23,2|ek24,30,4,3|lkM24 33v3M18 36q6 5 12 0',
    rabbit: 'ew17,13,4,10|ew31,13,4,10|cw24,30,13|dk19,28,2|dk29,28,2|prM22 32h4l-2 3z|lkM24 35v3',
    fish: 'pbM31 24l12-10v20z|pbM4 24q15-20 30 0-15 20-30 0z|dk13,22,2|lkM21 16q5 8 0 16',
    duck: 'pyM16 25q8 4 14-1t14-6q1 22-16 22-18 0-16-13z|cy15,17,9|prM7 15l-6 4 7 3z|dk14,15,1.8|lkM24 32q6 4 11-1',
    bird: 'pbM8 24a13 13 0 0125-5l11 14-14 0a13 13 0 01-22-9z|pyM9 19l-7 3 6 4z|dk16,19,1.8|prM20 27q8 8 14 2-4-7-14-2z|lkM19 36v7M25 36v7',
    camel: 'poM5 42V28q0-7 7-8 1-10 6-10t6 8q1-8 6-8t5 11v21h-5V32H11v10z|soM34 26q8 0 7-14|eo41,11,5,3|dk42,10,1',
    turtle: 'eg40,29,6,5|rg11,33,6,8,2|rg27,33,6,8,2|pgM5 34a18 20 0 0132 0z|lkM16 18l5 7-5 9M27 18l-6 7 6 9|dk42,28,1.4',
    snail: 'pyM4 41q0-5 6-5h25q2 0 2-6v-8h6v12q0 7-8 7z|cr20,25,13|lkM20 25q3-4 5 1t-7 5-7-9 12-4|lkM38 22l-2-8M42 22l3-8',
    butterfly: 'er14,16,10,9,25|er34,16,10,9,-25|ey16,33,8,7,-20|ey32,33,8,7,20|rk22,12,4,28,2|lkM23 12q-2-7-7-8M25 12q2-7 7-8',
    bee: 'ew18,14,6,9,-25|ew30,14,6,9,25|ey24,29,17,12|lkM18 18v22M25 17v24M32 19v20|dk12,27,1.8|lkM41 29h5',
    ladybug: 'ck24,13,8|cr24,28,15|lkM24 13v30|dk16,24,2.6|dk32,24,2.6|dk17,34,2.6|dk31,34,2.6|lkM20 7l-3-5M28 7l3-5',
    spider: 'lkM24 24L7 14M24 26L4 26M24 28L7 40M24 24l17-10M24 26h20M24 28l17 12M24 2v12|cr24,27,10|dw20,24,2.6|dw28,24,2.6|dk20,24,1.2|dk28,24,1.2',
    snake: 'sgM8 40h24q8 0 8-7t-8-7H18q-8 0-8-7t8-7h12|eg33,12,7,5|dk35,11,1.6|lrM40 12h6',
    whale: 'pbM4 29q0-13 16-13 12 0 15 10 5-2 4-11l6 3q1 21-19 22H16Q4 40 4 29z|dk12,27,2|lbM17 13V7M17 7q-5-4-7 1M17 7q5-4 7 1|lkM5 33q8 3 15 0',
    octopus: 'srM12 30q0 9-7 10M20 32v10M28 32v10M36 30q0 9 7 10|prM10 19a14 14 0 0128 0v13H10z|dk19,20,2|dk29,20,2|lkM20 26q4 4 8 0',
    crab: 'lrM12 30l-8 6M14 35l-7 7M36 30l8 6M34 35l7 7M13 25L8 18M35 25l5-7|prM3 18q-2-11 8-12l-2 6 6-1q0 8-6 9z|prM45 18q2-11-8-12l2 6-6-1q0 8 6 9z|er24,30,14,9|dk20,27,2|dk28,27,2',
    owl: 'poM9 8l8 4h14l8-4v24a15 12 0 01-30 0z|cw17,20,7|cw31,20,7|dk17,20,3|dk31,20,3|pyM21 26h6l-3 5z|lkM18 36q3 3 6 0 3 3 6 0',
    penguin: 'ek24,25,14,19|ew24,28,9,14|dw19,14,2.6|dw29,14,2.6|dk19,14,1.2|dk29,14,1.2|pyM20 18h8l-4 5z|ey17,43,5,2.5|ey31,43,5,2.5',
    elephant: 'cb10,20,9|cb38,20,9|cb24,20,13|pbM19 28h10v8q0 4 4 4t4-4h4q0 9-9 9T19 36z|dk19,18,2|dk29,18,2|lkM20 33h8',
    lion: 'co24,24,20|cy24,25,13|dk19,23,2|dk29,23,2|pkM21 28h6l-3 3z|lkM24 31v2q-3 3-6 1M24 33q3 3 6 1',
    sheep: 'lkM17 36v8M30 36v8|pwM12 34q-9-2-7-10 0-7 8-7 3-8 11-6 8-3 11 5 8 1 7 9 0 8-9 9z|ek12,24,7,9|dw10,22,1.8|dw15,22,1.8',
    frog: 'cg14,13,7|cg34,13,7|eg24,27,19,14|dw14,12,4|dw34,12,4|dk14,12,2|dk34,12,2|lkM12 30q12 8 24 0',
    giraffe: 'pyM17 44V22L9 20q-4-3 0-7l10-5q8 0 9 7v29z|lkM19 8l-2-5M24 9l1-5|dk15,14,1.6|do22,22,2.6|do22,31,3|do24,39,2.4',
    goat: 'pwM12 14q12-6 24 0v14q-4 13-12 13T12 28z|poM13 13Q12 4 4 5q2 4 5 11zM35 13q1-9 9-8-2 4-5 11z|ew7,20,6,3|ew41,20,6,3|dk18,22,2|dk30,22,2|lkM21 33h6M24 41v5',
    apple: 'prM24 14q-5-4-11-1-9 5-6 17 3 13 11 13 3 0 6-2 3 2 6 2 8 0 11-13 3-12-6-17-6-3-11 1z|lkM24 14q0-6 3-9|pgM27 9q4-7 12-5-3 7-12 5z',
    banana: 'pyM10 5q4-1 5 1 0 24 27 26 4 4 1 7Q10 46 7 14q0-6 3-9z|lkM12 13q4 18 26 23|pkM10 4h5v5h-5z',
    watermelon: 'pgM3 17a21 21 0 0042 0z|prM8 17a16 16 0 0032 0z|dk17,22,1.6|dk24,26,1.6|dk31,22,1.6',
    grapes: 'lkM24 12V4|pgM25 9q6-7 14-3-4 7-14 3z|cp15,17,5.500|cp24,17,5.500|cp33,17,5.500|cp19.500,25,5.500|cp28.500,25,5.500|cp24,33,5.500|cp24,41,4.500',
    cherry: 'lkM14 31Q18 12 35 5M33 33Q34 16 35 5|pgM35 5q-10-4-15 4 9 4 15-4z|cr14,35,9|cr34,36,9|lwM10 33q1-3 4-3M30 34q1-3 4-3',
    strawberry: 'prM8 17q16-7 32 0-1 18-16 27Q9 35 8 17z|pgM10 15l8-1-2-8 8 6 8-6-2 8 8 1-9 5-5-4-5 4z|dy17,25,1.4|dy24,28,1.4|dy31,25,1.4|dy21,34,1.4|dy28,34,1.4',
    orange: 'cy24,27,17|pgM24 10q3-8 14-7-3 9-14 7z|lkM24 27v-13M24 27l12-7M24 27l12 7M24 27v13M24 27l-12 7M24 27l-12-7',
    pineapple: 'pgM24 18L12 10l8 1-3-8 7 6 7-6-3 8 8-1z|ey24,31,11,14|lkM16 23l14 18M32 23L18 41M14 31l9 13M34 31l-9 13M21 18l13 14M27 18L14 32',
    lemon: 'pyM5 24q4-2 6-7 13-13 27 1 1 4 5 6-4 2-5 6-14 14-27 1-2-5-6-7z|lkM17 18q4-4 9-4',
    carrot: 'pyM14 17q9-6 18 0 2 9-9 28-10-19-9-28z|lkM15 24h6M32 27h-6M19 33h5|pgM23 15q-9-4-9-11 6 0 9 6 0-6 5-8 2 5-1 9 5-4 8-1-3 6-12 5z',
    corn: 'ey24,20,10,17|lkM18 8v26M24 4v32M30 8v26M15 14h18M14 21h20M15 28h18|pgM24 45Q7 40 10 19q10 6 14 17 4-11 14-17 3 21-14 26z',
    eggplant: 'ppM30 13q8 6 5 17-5 14-18 13-12-2-9-14 3-8 12-12z|pgM17 18q6-11 15-9l5-6 4 3-6 6q3 6 1 11l-6-5-4 4-3-5z',
    mushroom: 'pwM18 25h12l2 15q-8 6-16 0z|prM4 25Q5 6 24 5q19 1 20 20-20 6-40 0z|dw15,17,3.500|dw26,12,3|dw34,20,3.500',
    chili: 'prM12 14q9-6 14 1 1 16 17 24-22 8-31-12-3-9 0-13z|pgM11 15q0-6 7-6l2-6 4 1-1 6q5 2 5 7-8-3-17-2z',
    tomato: 'cr24,28,16|pgM24 17l-11 2 6-6-6-5 9 1 2-6 2 6 9-1-6 5 6 6z',
    bread: 'pyM6 20q-4-12 10-12h16q14 0 10 12-1 2-3 3v17H9V23q-2-1-3-3z|lkM17 18v7M24 18v7M31 18v7',
    egg: 'ew24,26,15,19|lkM14 25l4-4 4 5 4-5 4 5 4-4',
    friedegg: 'pwM8 20Q8 6 22 9q11-7 17 5 9 7 1 16-1 12-14 11Q8 44 9 33q-7-6-1-13z|cy24,25,8',
    cheese: 'pyM4 27L32 9q11 2 12 18v13H4z|lkM4 27h40|co14,34,3|co27,33,4|co37,36,2.500',
    pizza: 'pyM5 12q19-10 38 0L24 45z|poM3 12q21-13 42 0l-3 6q-18-9-36 0z|cr20,22,4|cr30,24,3.500|cr24,33,3',
    burger: 'poM6 20Q7 7 24 7t18 13z|pgM4 21h40l-4 6-5-3-5 3-6-3-6 3-5-3-5 3z|rk6,28,36,5,2.500|poM6 35h36q0 7-7 7H13q-7 0-7-7z|dw17,13,1.300|dw25,12,1.300|dw32,15,1.300',
    icecream: 'poM14 23h20L24 45z|cr24,16,11|lkM18 25l10 11M30 25L20 36|cy24,5,3',
    cake: 'pwM6 25h36v17H6z|prM6 25q0-6 5-6h26q5 0 5 6-3 6-6 0-3 6-6 0-3 6-6 0-3 6-6 0-3 6-6 0-3 6-6 0z|rb22,9,4,10|pyM24 1q4 5 0 7-4-2 0-7z',
    donut: 'co24,24,19|prM24 7a17 17 0 1012 29q-2-3 2-5 3-3 2-8A17 17 0 0024 7z|cw24,24,6|lyM14 18l3 2M32 14l-3 2M35 25h-3M16 32l3-2M27 36v-3',
    candy: 'prM15 21L3 14v20l12-7zM33 21l12-7v20l-12-7z|cy24,24,10|lkM18 17q8 6 4 16M27 15q7 7 2 18',
    lollipop: 'lkM24 28v18|cr24,17,14|lwM24 17q4-4 5 1t-7 5-8-8 11-7 9 12',
    popcorn: 'cw14,14,6|cw24,10,7|cw34,14,6|pwM9 18h30l-4 26H13z|prM9 18h6l3 26h-5zM21 18h6l-1 26h-4zM33 18h6l-4 26h-5z',
    fries: 'ry12,8,5,20|ry18,4,5,24|ry25,6,5,22|ry31,9,5,20|prM9 20q15 9 30 0l-3 24H12z',
    tea: 'pwM12 10h24l-3 30q-9 5-18 0z|poM13 19h22l-2 21q-9 4-18 0z|pgM22 20q-4-8 4-12 3 7-4 12z',
    dallah: 'pyM16 18q8-3 16 0-3 5 3 13 3 8-3 12H16q-6-4-3-12 6-8 3-13z|pyM17 17q0-6 7-8 7 2 7 8z|lkM24 9V4|pyM16 21L4 13l2 9 8 6z|lkM33 20q10 0 9 9t-8 8',
    cup: 'pwM8 13h30l-4 20q-11 7-22 0z|lgM10 22h26|lkM37 17q9 0 7 7t-9 5|ey23,41,16,3.500',
    milk: 'pwM13 18l6-10h14l5 10v26H13z|pbM13 26h25v10H13z|rk19,4,14,5,1|lkM13 18h25',
    honey: 'pyM10 16h28q4 5 4 13t-5 15H11q-5-6-5-15t4-13z|ro10,7,28,9,3|pwM14 26h20v10H14z|lyM18 31h12',
    house: 'pwM9 22h30v21H9z|prM3 24L24 5l21 19z|rg20,29,9,14|ry12,28,6,6|ry31,28,6,6',
    tower: 'pyM16 16h16l3 28H13z|prM12 16V6h6v4h3V6h6v4h3V6h6v10z|rk21,21,6,8,3|poM20 44v-7a4 4 0 018 0v7z',
    tent: 'pwM24 6l20 36H4z|prM24 6l-8 36H4zM24 6l8 36h12z|pkM24 25l5 17H19z|lkM24 6V2',
    mosque: 'rw8,26,26,18|pgM10 26q0-12 11-15 11 3 11 15z|lkM21 11V6|rw37,14,6,30|pgM36 14l4-9 4 9z|poM17 44V34a4 4 0 018 0v10z',
    lighthouse: 'pwM17 17h14l4 27H13z|prM16 24h16l1 7H15zM14 38h20l1 6H13z|ry18,9,12,8|prM16 9l8-6 8 6z|lyM14 12L4 9M34 12l10-3',
    door: 'ro11,4,26,40,2|ry16,9,16,12,1|rg16,25,16,14,1|cy33,24,1.800',
    window: 'ro7,7,34,34,2|rb11,11,12,12|rb25,11,12,12|rb11,25,12,12|rb25,25,12,12',
    chair: 'lkM14 30v14M34 30v14|ro12,4,5,28,2|ro31,4,5,28,2|rr16,8,16,14,3|rr11,26,26,7,3',
    bed: 'ro4,12,5,30,2|ro39,22,5,20,2|rr9,26,30,11,2|rw10,19,13,8,4',
    couch: 'lkM11 38v5M37 38v5|rr9,11,30,20,6|rr3,20,9,19,4|rr36,20,9,19,4|ry12,26,24,11,3',
    lamp: 'lkM24 24v16|pyM15 6h18l7 19H8z|eo24,42,12,3.500',
    candle: 'rw16,18,16,26,2|lkM24 18v-4|pyM24 2q8 8 0 13-8-5 0-13z|lrM16 27q4 4 8 0t8 0',
    bulb: 'pyM16 33q0-4-4-8a15 15 0 1124 0q-4 4-4 8z|rk17,34,14,8,3|lkM19 21l5 4 5-4M24 25v8',
    clock: 'cw24,24,20|lkM24 11v13l9 6|dr24,24,2.500|lkM24 5v2M24 41v2M5 24h2M41 24h2',
    alarm: 'cr11,10,6|cr37,10,6|lkM13 39l-5 6M35 39l5 6|cw24,26,17|lkM24 16v10h8',
    key: 'pyM22 21h22v6h-4v6h-5v-6h-4v5h-5v-5h-4z|cy14,24,11|cw13,24,4.500',
    lock: 'lkM14 22v-7a10 10 0 0120 0v7|ry8,21,32,23,4|ck24,30,3.500|lkM24 32v6',
    umbrella: 'lkM24 22v16q0 6 6 6t5-6|prM3 24A21 20 0 0145 24q-5-5-10 0-6-5-11 0-5-5-11 0-5-5-10 0z|lkM24 4V1',
    glasses: 'cb13,26,9|cb35,26,9|lkM22 25q2-3 4 0M4 25L7 13M44 25l-3-12',
    hat: 'eo24,35,21,6|poM12 34q0-24 8-24 4 3 8 0 8 0 8 24-12 5-24 0z|prM12 33l1-7q11 4 22 0l1 7q-12 5-24 0z',
    shirt: 'pbM16 6q8 6 16 0l13 9-6 9-5-3v22H14V21l-5 3-6-9z|lwM24 14v26',
    shoe: 'prM5 14l9-4 10 13 15 4q6 2 5 9H5z|rw4,35,41,6,2|lwM17 18l5-3M21 23l5-3',
    sock: 'pgM17 4h16v22q-1 5-6 8l-9 8q-8 5-12-2-3-6 4-10l7-5z|rw16,4,18,7,1|lwM17 17h16',
    ring: 'cy24,31,14|cw24,31,8.500|pbM16 9l4-6h8l4 6-8 9z',
    crown: 'pyM5 13l11 10L24 6l8 17 11-10-4 27H9z|cr24,31,3.500|dg15,32,2|dg33,32,2|lkM9 40h30',
    bag: 'lkM16 17v-5a8 8 0 0116 0v5|rr7,16,34,28,5|ry14,29,20,10,2|lkM7 23h34M24 29v4',
    suitcase: 'lkM17 13V6h14v7|ro5,13,38,28,4|ry12,13,5,28|ry31,13,5,28',
    book: 'prM24 11Q14 5 4 9v30q10-4 20 2z|pwM24 11q10-6 20-2v30q-10-4-20 2z|lkM30 17q4-2 8-1M30 25q4-2 8-1|lwM10 17q4-1 8 1M10 25q4-1 8 1',
    pencil: 'pyM10 30L32 8l8 8-22 22z|pwM10 30L5 43l13-5z|prM32 8l4-4q3-2 6 1t1 7l-3 4z|pkM7 38l-2 5 5-2z',
    scissors: 'pwM21 25L34 3q4 4 2 10l-10 15zM27 25L14 3q-4 4-2 10l10 15z|nr14,36,7|nr34,36,7|lrM19 31l5-6 5 6|dk24,23,1.800',
    envelope: 'rw4,10,40,28,3|lkM5 12l19 15 19-15M5 37l13-14M43 37L30 23|cr24,27,4',
    phone: 'rk12,3,24,42,4|rb15,9,18,28,1|dw24,41,1.600',
    oldphone: 'prM12 22h24l5 21H7z|prM3 17q0-10 21-10t21 10v5H33v-5q-9-3-18 0v5H3z|cw24,32,6.500|dk24,32,2',
    tv: 'lkM17 3l7 8 7-8|ro4,11,40,29,4|rb9,16,24,19,2|cy38,20,2|cy38,28,2|lkM13 40v4M35 40v4',
    camera: 'ro16,7,16,9,2|rk4,13,40,27,4|cw24,27,10|cb24,27,5.500|ry35,17,5,4,1',
    mic: 'cy24,13,0|rr16,3,16,25,8|lkM10 21a14 14 0 0028 0M24 35v7M15 43h18|lwM17 12h14M17 18h14',
    headphones: 'lkM8 29v-6a16 16 0 0132 0v6|rr4,26,10,16,4|rr34,26,10,16,4',
    drum: 'prM6 18v18q18 12 36 0V18z|ew24,17,18,7|lyM6 24l9 17 9-17 9 17 9-17|lkM33 3L25 15M43 6L30 16',
    oud: 'poM24 18q14 5 14 16-2 11-14 11T10 34q0-11 14-16z|ck24,31,4|ry21,5,6,17,1|pkM21 8l-7-4 1-2 13 3v3z|lkM18 39h12',
    bell: 'pyM7 36q5-5 5-15Q13 7 24 7t12 14q0 10 5 15z|lkM24 7V3|co24,40,4|lkM7 36h34',
    balloon: 'er24,18,14,16|prM21 34h6l2 5H19z|lkM24 39q-5 3 0 7|lwM16 15q1-6 6-7',
    gift: 'rg7,21,34,23,2|rg4,14,40,9,2|ry20,14,8,30|prM24 14Q8 14 12 6q7-5 12 8zM24 14q16 0 12-8-7-5-12 8z',
    kite: 'prM24 3l14 17-14 17L10 20z|pyM24 3l14 17H24zM24 37L10 20h14z|lkM24 37q6 3 1 5t2 5',
    ball: 'cw24,24,20|pkM24 15l8 6-3 9H19l-3-9z|lkM24 15V5M32 21l10-4M29 30l6 9M19 30l-6 9M16 21L6 17',
    dice: 'rw6,6,36,36,7|dr15,15,3.500|dr33,15,3.500|dr24,24,3.500|dr15,33,3.500|dr33,33,3.500',
    trophy: 'lkM13 10H5q0 13 10 14M35 10h8q0 13-10 14|pyM12 5h24q1 25-12 25T12 5z|ry21,29,6,8|ro13,37,22,7,2',
    medal: 'prM12 3h10l6 16h-10z|pbM36 3H26l-6 16h10z|cy24,31,13|prM24 23l2 5h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z',
    flag: 'lkM10 3v43|prM10 6q9-5 17 0t15 0v21q-8 5-15 0t-17 0z|lwM10 16q9-5 17 0t15 0',
    magnet: 'prM6 6h11v20q0 7 7 7t7-7V6h11v20q0 18-18 18T6 26z|pwM6 6h11v8H6zM31 6h11v8H31z',
    hammer: 'ro21,14,7,31,2|pkM9 6h22q8 0 10 9l-9-1v3H9z',
    axe: 'ro22,4,6,41,2|pbM22 8Q12 4 6 7q-3 9 1 18 6 1 15-4z',
    saw: 'pbM17 16l28 10v8l-3-3-3 4-3-4-3 4-3-4-3 4-3-4-3 4-3-4-3 2z|poM3 14h12q4 3 4 9t-4 10H3q-3-9 0-19z|cw10,23,4',
    ladder: 'lkM15 4l-4 41M33 4l4 41|soM14 13h20M13 22h22M12 31h24M12 40h25',
    bucket: 'lkM8 17Q8 3 24 3t16 14|pbM7 17h34l-5 26q-12 4-24 0z|ew24,17,17,5',
    broom: 'ro22,2,5,25,2|pyM15 27h19l5 17H10z|rr14,24,21,6,2|lkM18 34l-2 10M24.500 34v10M31 34l2 10',
    spoon: 'rw21,22,6,24,3|ew24,13,9,11',
    knife: 'pwM20 3q12 5 11 25H20z|ro19,28,10,17,3|dk24,34,1.400|dk24,39,1.400',
    fork: 'pwM13 3v13q0 8 8 9v20h6V25q8-1 8-9V3h-4v12h-3V3h-4v12h-3V3h-4z',
    pot: 'rk2,20,8,5,2|rk38,20,8,5,2|rr8,16,32,25,5|ro6,12,36,6,3|ck24,9,3',
    teapot: 'lkM36 20q11 0 8 9t-10 7|pbM12 24L2 17l3 12 9 8z|pbM10 27q0-12 14-12t14 12q0 16-7 16H17q-7 0-7-16z|cy24,12,3.500|lyM12 28h24',
    bottle: 'pbM19 12h10q0 6 5 9v20q0 4-4 4H18q-4 0-4-4V21q5-3 5-9z|rr18,3,12,8,2|rw14,27,20,9',
    basket: 'lkM10 21Q12 4 24 4t14 17|poM4 20h40l-5 24H9z|lyM8 28h32M9 36h30|lkM18 20l2 24M30 20l-2 24',
    car: 'prM3 34V25q1-3 8-4l6-10h16l7 10q5 1 5 5v8z|pbM15 20l4-6h5v6zM27 14h4l4 6h-8z|ck13,35,6|ck35,35,6|dw13,35,2|dw35,35,2',
    bus: 'ry4,9,40,29,4|rb8,14,8,9,1|rb19,14,8,9,1|rb30,14,10,9,1|lrM4 29h40|ck13,38,5.500|ck35,38,5.500|dw13,38,1.800|dw35,38,1.800',
    truck: 'rg2,11,27,24,2|prM29 18h9l7 9v8H29z|pbM32 21h5l4 6h-9z|ck12,37,5.500|ck36,37,5.500|dw12,37,1.800|dw36,37,1.800',
    bike: 'nk11,33,9|nk37,33,9|lrM11 33l8-15h13l5 15M19 18l5 15 8-15M11 33h13M32 18l-2-6h6M16 14h7',
    train: 'rr22,8,20,28,2|rb26,13,12,9,1|rr5,20,18,16,3|rk9,9,7,11,1|ck11,38,5|ck23,38,5|ck36,38,5|cw12,4,3',
    plane: 'pwM24 2q5 4 5 12l16 11v5l-16-5-1 11 6 5v3l-10-2-10 2v-3l6-5-1-11-16 5v-5l16-11q0-8 5-12z|pbM21 12q3-6 6 0z|prM18 41l6-6 6 6-6 2z',
    helicopter: 'lkM5 7h38M24 7v7|pgM30 22l15-5v9l-15 6z|pgM7 27q0-14 16-14t14 14q-1 10-14 10T7 27z|pbM8 25q2-8 11-8v9z|lkM16 37v6M29 37v6M9 43h28',
    rocket: 'prM15 26L6 38l10-2zM33 26l9 12-10-2z|pwM24 2q12 12 9 34H15Q12 14 24 2z|cb24,19,5|pyM18 36h12l-6 10z|prM17.500 11Q20 5 24 2q4 3 6.500 9z',
    sailboat: 'lkM24 4v32|prM26 5q15 12 16 25H26z|pyM22 10v20H8q3-13 14-20z|poM4 34h40l-7 10H11z',
    ship: 'ry13,14,22,14,1|rr20,4,8,10|pkM3 28h42l-6 15H10z|cb18,21,2.500|cb30,21,2.500|lwM5 33h38',
    airballoon: 'lkM16 27l4 10M32 27l-4 10|cr24,17,15|pyM24 2q-11 14-4 30h8q7-16-4-30z|ro18,36,12,9,2',
    submarine: 'lkM24 14V5h7|ry18,12,13,10,2|ey22,30,19,12|pyM40 30l6-9v18z|cb13,29,3.500|cb24,29,3.500|cb35,29,2.500',
    sun: 'lyM24 2v7M24 39v7M2 24h7M39 24h7M8 8l5 5M35 35l5 5M40 8l-5 5M13 35l-5 5|cy24,24,12',
    moon: 'pyM31 5A20 20 0 1043 33 17 17 0 0131 5z',
    star: 'pyM24 3l6.500 14 15 2-11 10.500 3 15.500L24 37.500 10.500 45l3-15.500L2.500 19l15-2z',
    cloud: 'pwM12 38Q2 37 3 28q1-8 10-8Q15 9 26 9t13 12q7 1 7 9t-8 8z',
    rain: 'pbM12 28Q3 27 4 19t10-7q3-8 12-8t11 10q7 1 7 7t-8 7z|lbM14 33l-3 9M24 33l-3 9M34 33l-3 9',
    lightning: 'pyM27 2L8 27h13l-4 19 22-27H26z',
    rainbow: 'arM4 38a20 20 0 0140 0|ayM10 38a14 14 0 0128 0|agM16 38a8 8 0 0116 0|ew8,39,7,5|ew40,39,7,5',
    snowflake: 'lbM24 3v42M6 13.500l36 21M42 13.500l-36 21M18 6l6 6 6-6M18 42l6-6 6 6M7 21l8-2-3-8M41 27l-8 2 3 8M41 21l-8-2 3-8M7 27l8 2-3 8',
    snowman: 'cw24,33,13|cw24,14,9|dk21,12,1.500|dk27,12,1.500|pyM24 15l8 2-8 2z|prM15 21q9 5 18 0v4q-9 5-18 0z|dk24,31,1.500|dk24,37,1.500',
    tree: 'ro20,28,8,17,1|cg14,22,10|cg34,22,10|cg24,13,11|pgM14 20h20v11H14z',
    palm: 'poM22 18h5q0 14 3 27H18q4-13 4-27z|pgM24 18Q8 6 3 20q12-6 21-2zM24 18q16-12 21 2-12-6-21-2zM24 18Q14 0 8 6q10 2 16 12zM24 18Q34 0 40 6q-10 2-16 12z|do19,21,2.500|do29,21,2.500',
    cactus: 'sgM24 26H12V16M24 22h12V12|rg18,4,12,32,6|poM13 35h22l-3 11H16z|lkM22 12v3M26 19v3M22 26v3',
    flower: 'sgM24 28v17|pgM24 40q10-2 12-9-11 0-12 9z|cr24,8,6|cr15,14,6|cr33,14,6|cr18,24,6|cr30,24,6|cy24,17,6',
    leaf: 'pgM8 40Q2 8 42 5q1 38-34 35z|lkM5 44Q14 24 32 14M17 27v-9M17 28h11',
    mountain: 'pgM2 42L17 14l9 16 6-9 14 21z|pwM17 14l-6 11 4-1 3 4 5-4z',
    volcano: 'poM3 44l15-26h12l15 26z|prM18 18h12l3 6-3 5-4-4-3 8-4-8-4 1z|prM24 15q-9-6-2-12 1 3 4 3 1-4 4-4 5 8-3 13z',
    island: 'pbM2 34h44v10H2z|pyM8 35q16-14 32 0-16 5-32 0z|soM25 28q0-9-2-15|pgM23 13Q12 5 8 15q9-3 15-2zM23 13q11-8 16 2-9-3-16-2zM23 13q-3-10 6-10 1 5-6 10z',
    fire: 'prM24 3q3 9 10 14 8 8 5 18-4 10-15 10T9 35q-2-9 5-15 1 4 4 5 1-14 6-22z|pyM24 26q8 7 6 13-2 5-6 5t-6-5q-1-5 6-13z',
    drop: 'pbM24 3q15 18 15 27a15 15 0 01-30 0Q9 21 24 3z|lwM15 30q0 8 8 9',
    planet: 'cy24,24,13|lrM12 31Q0 39 3 41t25-10T45 7q-3-3-11 5',
    earth: 'cb24,24,20|pgM10 10q7-3 12 0 2 6-4 9t-4 7l-9-2q-1-8 5-14zM28 20q8-4 15 0 2 11-8 20-7-1-5-9-6-4-2-11z',
    heart: 'prM24 43Q3 28 4 16 6 6 15 6q6 0 9 6 3-6 9-6 9 0 11 10 1 12-20 27z|lwM11 17q1-5 5-5',
    hand: 'pyM13 26V11a3 3 0 016 0v-4a3 3 0 016 0v2a3 3 0 016 0v5a3 3 0 016 0v17q0 14-13 14-7 0-10-6L6 29q0-6 7-3z|lkM19 11v10M25 9v12M31 14v8',
    eye: 'pwM2 25Q24 3 46 25 24 47 2 25z|cb24,25,10|dk24,25,5|dw27,22,1.800',
    tooth: 'pwM24 9q-6-4-12-2-9 5-5 17 3 6 3 12 1 9 5 8 4-1 5-10 1-4 4-4t4 4q1 9 5 10 4 1 5-8 0-6 3-12 4-12-5-17-6-2-12 2z',
    robot: 'lkM24 12V5|cr24,4,3|rb8,12,32,24,5|cy17,22,4|cy31,22,4|lkM17 31h14|rk4,19,4,10,1|rk40,19,4,10,1|rb17,36,14,8',
    ghost: 'pwM7 44V22Q8 4 24 4t17 18v22l-6-5-5 5-6-5-6 5-5-5z|dk18,20,3|dk30,20,3|ek24,29,3,4',
    traffic: 'rk14,2,20,36,5|cr24,9,4.500|cy24,20,4.500|cg24,31,4.500|rk21,38,6,8',
    anchor: 'nk24,8,4.500|lkM24 13v30M14 20h20|skM6 29q2 14 18 14t18-14|pkM2 32l5-9 6 8zM46 32l-5-9-6 8z',
    chest: 'poM5 22Q6 8 14 8h20q8 0 9 14z|ro5,22,38,20,2|lyM14 8v34M34 8v34|lkM5 22h38|ry20,18,8,10,1|dk24,23,1.600',
    target: 'cr24,25,19|cw24,25,13|cr24,25,7|lkM24 25L42 7|pyM37 12l1-8 3 3 5 1-3 5z',
    diamond: 'pbM12 8h24l10 12-22 25L2 20z|lkM2 20h44M12 8l5 12 7 25 7-25 5-12M17 20l7-12 7 12',
    hourglass: 'pwM12 7h24q0 11-9 17 9 6 9 17H12q0-11 9-17-9-6-9-17z|pyM16 14h16q-3 5-8 8-5-3-8-8zM14 41q1-7 10-9 9 2 10 9z|ro8,2,32,6,2|ro8,40,32,6,2',
    thermometer: 'pwM18 7a6 6 0 0112 0v22a10 10 0 11-12 0z|cr24,36,6|srM24 34V17|lkM34 9h5M34 16h5M34 23h5',
    syringe: 'pwM15 21l13-13 12 12-13 13z|pbM21 27l6 6 13-13-6-6z|lkM21 27L5 43M34 14l8-8M37 2l9 9M25 5l18 18',
    battery: 'rg5,14,34,22,4|rk39,20,5,10,2|pyM24 16l-9 10h7l-2 8 9-10h-7z',
    compass: 'cy24,24,20|cw24,24,14|prM24 12l4 12h-8z|pkM24 36l4-12h-8z|dw24,24,1.500',
    telescope: 'lkM22 28l-8 17M24 28v17M26 28l8 17|pbM6 22L34 8l5 11-28 12z|pyM34 6l7-3 6 14-7 3z|rk2,23,8,7,2',
    swing: 'lkM8 44L15 5h18l7 39M20 5v26M28 5v26|rr15,30,18,5,2',
    well: 'lkM10 28V13M38 28V13M24 13v9|prM4 14L24 3l20 11z|rw7,27,34,17,2|lkM7 35h34M18 27v8M30 27v8M24 35v9|ro20,20,8,7,1',
    pyramid: 'cy40,9,5|pyM20 8L2 42h36z|poM20 8l18 34h8z|lkM12 24h16M7 33h26',
    bridge: 'pbM2 38h44v7H2z|prM2 24h44v7H2z|lkM12 40V8M36 40V8M2 24Q10 20 12 8q12 26 24 0 2 12 10 16',
    igloo: 'pwM3 40a21 26 0 0142 0z|lkM9 27h30M6 33h9M33 33h9M17 18h14M24 14v13M16 18v9M32 18v9|pkM17 40v-5a7 7 0 0114 0v5z',
    sword: 'pwM21 30V8l3-6 3 6v22z|ry13,29,22,5,2|ro21,34,6,9,1|cr24,44,2.500',
    shield: 'pgM24 3q9 6 18 5 2 27-18 37Q4 35 6 8q9 1 18-5z|pyM24 14l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    bow: 'prM24 24L6 11q-6 13 0 26zM24 24l18-13q6 13 0 26z|ry19,18,10,12,3',
    button: 'cr24,24,20|nw24,24,14|dk19,19,2.500|dk29,19,2.500|dk19,29,2.500|dk29,29,2.500',
    puzzle: 'pgM6 14h11q-3-9 5-9t5 9h12v11q8-3 8 5t-8 5v9H6V33q8 3 8-4t-8-4z',
  };
  const NS = 'http://www.w3.org/2000/svg';
  function part(t) {
    const o = t[0], c = t[1], a = t.slice(2), n = a.split(',');
    const mk = (tag, cls, at) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); for (const k of Object.keys(at)) if (at[k] !== undefined) e.setAttribute(k, at[k]); return e; };
    if (o === 'p') return mk('path', 'tdk-f tdk-' + c, { d: a });
    if (o === 'l' || o === 's' || o === 'a') return mk('path', `tdk-${o} tdk-${c}`, { d: a });
    if (o === 'c' || o === 'n' || o === 'd') return mk('circle', `tdk-${o === 'c' ? 'f' : o === 'n' ? 'l' : 'd'} tdk-${c}`, { cx: n[0], cy: n[1], r: n[2] });
    if (o === 'e') return mk('ellipse', 'tdk-f tdk-' + c, { cx: n[0], cy: n[1], rx: n[2], ry: n[3], transform: n[4] ? `rotate(${n[4]} ${n[0]} ${n[1]})` : undefined });
    return mk('rect', 'tdk-f tdk-' + c, { x: n[0], y: n[1], width: n[2], height: n[3], rx: n[4] || 0 });
  }
  function draw(id) {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', 'tdk-art'); s.setAttribute('aria-hidden', 'true');
    s.append(...String(ART[id] || '').split('|').filter(Boolean).map(part));
    return s;
  }

  if (!document.getElementById('tdk-css')) document.head.append(h('style', { id: 'tdk-css' }, `
.tdk-art{display:block;width:100%;height:100%;overflow:visible}
.tdk-art *{stroke-linejoin:round;stroke-linecap:round}
.tdk-r{--k:var(--c-danger)}.tdk-g{--k:var(--c-primary)}.tdk-y{--k:var(--c-gold)}.tdk-b{--k:var(--c-accent)}.tdk-o{--k:color-mix(in srgb,var(--c-warning) 62%,var(--c-border))}.tdk-p{--k:var(--c-violet)}.tdk-w{--k:var(--c-surface)}.tdk-k{--k:var(--c-text)}
.tdk-f{fill:var(--k);stroke:var(--c-text);stroke-width:1.7}
.tdk-d{fill:var(--k)}
.tdk-l{fill:none;stroke:var(--k);stroke-width:1.9}.tdk-s{fill:none;stroke:var(--k);stroke-width:5}.tdk-a{fill:none;stroke:var(--k);stroke-width:6}
.tdk-play{display:flex;flex-direction:column;gap:10px}
.tdk-stage{--w:min(72vw,300px);display:flex;flex-direction:column;align-items:center;gap:16px;padding:8px 0}
.tdk-tv .tdk-stage{--w:min(38vw,52vh);gap:2.4vh}
.live-in .tdk-stage{--w:190px;gap:12px}
.tdk-slot{position:relative;width:var(--w);aspect-ratio:1}
.tdk-back,.tdk-big{position:absolute;inset:0;border-radius:var(--r-lg)}
.tdk-back{border:3px dashed var(--c-edge);background:var(--c-bg-soft);display:grid;place-items:center;font-weight:700;font-size:calc(var(--w)*.34);line-height:1;color:var(--c-primary)}
.tdk-big{padding:9%;background:var(--c-surface);border:4px solid var(--c-gold-edge);box-shadow:0 8px 0 var(--c-edge);visibility:hidden}
.tdk-big.on{visibility:visible;animation:tdk-in .14s ease both}
@keyframes tdk-in{0%{transform:scale(.86)}100%{transform:none}}
.tdk-dots{display:flex;gap:6px}
.tdk-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--c-edge);background:var(--c-surface)}
.tdk-dots i.on{background:var(--c-primary);border-color:var(--c-primary)}
.tdk-bar{display:flex;align-items:center;gap:12px;scroll-margin-top:8px}
.tdk-sec{min-width:1.5em;text-align:center;font-weight:700;font-size:44px;line-height:1;color:var(--c-primary);font-variant-numeric:tabular-nums}
.tdk-bar .pbar{flex:1}
.tdk-bar .btn{flex:none}
.tdk-seq{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.tdk-s1{position:relative;aspect-ratio:1;max-height:62px;width:100%;padding:3px;display:grid;place-items:center;border-radius:var(--r-md);border:2px dashed var(--c-edge);background:var(--c-bg-soft);color:var(--c-text-muted);font:inherit;font-weight:700;font-size:20px;line-height:1;cursor:pointer}
.tdk-s1 .tdk-art{height:100%;min-height:0}
.tdk-s1.full{border-style:solid;border-color:var(--c-primary);background:var(--c-surface)}
.tdk-s1.now{border:3px solid var(--c-gold-edge);background:var(--c-gold);color:var(--c-text)}
.tdk-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.tdk-c{position:relative;aspect-ratio:1;width:100%;padding:7px;border-radius:var(--r-md);border:2px solid var(--c-edge);background:var(--c-surface);box-shadow:0 4px 0 var(--c-edge);cursor:pointer;font:inherit}
.tdk-c:active{transform:translateY(4px);box-shadow:none}
.tdk-c.used{box-shadow:none;border-color:var(--c-primary);background:var(--c-bg-soft)}
.tdk-c.used .tdk-art{opacity:.3}
.tdk-n{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;font-size:34px;line-height:1;color:var(--c-primary)}
.tdk-res{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.tdk-tv .tdk-res{grid-template-columns:repeat(6,1fr);gap:.8vw;width:min(100% - 18px,96vh)}
.tdk-res>div{position:relative;aspect-ratio:1;padding:9%;border-radius:var(--r-md);border:3px solid var(--c-edge);background:var(--c-surface)}
.tdk-res>.ok{border-color:var(--c-success)}
.tdk-res>.no{border-color:var(--c-danger)}
.tdk-res b{position:absolute;top:-6px;inset-inline-start:-6px;min-width:26px;height:26px;padding:0 5px;display:grid;place-items:center;border-radius:99px;background:var(--c-text);color:var(--c-text-inverse);font-size:16px;line-height:1}
.tdk-res .ok b{background:var(--c-success)}.tdk-res .no b{background:var(--c-danger)}
.tdk-res small{position:absolute;top:-8px;inset-inline-end:-6px;width:46%;aspect-ratio:1;padding:3px;display:grid;place-items:center;border-radius:10px;border:2px solid var(--c-danger);background:var(--c-surface);color:var(--c-danger);font-weight:700;font-size:16px;line-height:1}
.tdk-res small.fine{width:28px;border-radius:50%;background:var(--c-success);border-color:var(--c-success);color:var(--c-text-inverse)}.tdk-res small.fine .ic{width:100%;height:100%}
.tdk-re{position:absolute;inset:0;padding:9%;border-radius:var(--r-lg);background:var(--c-surface);border:5px solid var(--c-edge);box-shadow:0 8px 0 var(--c-edge)}
.tdk-re.in{animation:tdk-in .16s ease both}
.tdk-re.ok{border-color:var(--c-success);animation:tdk-ok .4s ease both}
.tdk-re.no{border-color:var(--c-danger);animation:tdk-no .42s ease both}
@keyframes tdk-ok{0%{transform:scale(.94)}45%{transform:scale(1.07)}100%{transform:none}}
@keyframes tdk-no{0%{transform:rotateY(80deg)}45%{transform:rotateY(0) translateX(-9px)}65%{transform:translateX(8px)}85%{transform:translateX(-4px)}100%{transform:none}}
.tdk-q{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;font-size:calc(var(--w)*.4);line-height:1;color:var(--c-edge)}
.tdk-tag{position:absolute;top:-18px;inset-inline-start:-18px;width:64px;height:64px;padding:10px;display:grid;place-items:center;border-radius:50%;background:var(--c-success);color:var(--c-text-inverse)}
.tdk-re.no .tdk-tag{background:var(--c-danger)}.tdk-tag .ic{width:100%;height:100%}
.tdk-mine{position:absolute;bottom:-16px;inset-inline-end:-16px;width:40%;aspect-ratio:1;padding:8px;display:grid;place-items:center;border-radius:var(--r-md);border:4px solid var(--c-danger);background:var(--c-surface);font-weight:700}
.tdk-mine::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent 47%,var(--c-danger) 47.5%,var(--c-danger) 52.5%,transparent 53%)}
.tdk-dots.big i{width:18px;height:18px}.tdk-dots i.ok{background:var(--c-success);border-color:var(--c-success)}.tdk-dots i.no{background:var(--c-danger);border-color:var(--c-danger)}
.tdk-c,.tdk-s1.full{touch-action:none}
.tdk-c,.tdk-s1{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tdk-c.lift,.tdk-s1.lift{opacity:.25}
.tdk-s1.over{border:3px solid var(--c-gold-edge);background:var(--c-gold);transform:scale(1.12);z-index:2}
.tdk-ghost{position:fixed;z-index:80;left:0;top:0;padding:8px;border-radius:var(--r-md);background:var(--c-surface);border:3px solid var(--c-gold-edge);box-shadow:0 12px 26px color-mix(in srgb,var(--c-text) 35%,transparent);pointer-events:none}
.tdk-tv{width:100%;display:flex;flex-direction:column;align-items:center;gap:2vh}
.tdk-men{display:flex;flex-wrap:wrap;justify-content:center;gap:.5em}
.tdk-man{display:inline-flex;align-items:center;gap:.5em;padding:.2em .9em .2em .3em;border-radius:99px;border:2px solid var(--c-edge);background:var(--c-surface);font-weight:700}
.tdk-tv .tdk-man{font-size:clamp(17px,1.7vw,34px)}
.tdk-man b{color:var(--c-primary);font-variant-numeric:tabular-nums}
.tdk-man.done{background:var(--c-primary);border-color:var(--c-primary);color:var(--c-text-inverse)}.tdk-man.done b{color:var(--c-gold)}
.tdk-tv .tdk-sec{font-size:min(30vh,22vw)}
.live-in .tdk-sec{font-size:80px}
@media (max-width:350px){.tdk-s1{max-height:44px}.tdk-c{padding:5px}}
`));

  const secs = (at, total) => h('div', { class: 'tdk-sec', 'data-deadline': at, 'data-total': total, 'data-tick': '1' }, Math.max(0, Math.ceil((at - J.now()) / 1000)));
  const men = (v) => h('div', { class: 'tdk-men' }, v.placed.map((x) => { const p = J.player(x.id); return h('span', { class: 'tdk-man' + (x.done ? ' done' : '') }, J.avatar(p, 'sm'), p.name, x.done ? J.icon('check') : h('b', null, `${x.n}/${v.total}`)); }));

  /** «ركزوا» ثم البطاقات. الجدول كله واصل قبل، فالعرض ما يتقطع لو النت بطيء */
  function showing(root) {
    const back = h('div', { class: 'tdk-back' }), slot = h('div', { class: 'tdk-slot' }, back), text = h('div', { class: 'h2 center' }), dots = h('div', { class: 'tdk-dots' });
    const box = h('div', { class: 'tdk-stage' }, text, slot, dots);
    root.append(box);
    let cards = null, show = null, ready = 0, at = -2, on = null;
    const paint = () => {
      if (!box.isConnected) { clearInterval(tick); return; }
      const now = J.now();
      if (!show) { back.textContent = Math.max(1, Math.ceil((ready - now) / 1000)); return; }
      const t = now - show.at, i = Math.floor(t / show.step), vis = t >= 0 && i < cards.length && t - i * show.step < show.step - show.gap ? i : -1;
      back.textContent = '';
      if (vis !== at) {
        at = vis; if (on) on.classList.remove('on'); on = vis < 0 ? null : cards[vis];
        if (on) { on.classList.add('on'); J.sfx.play('tap'); text.textContent = `البطاقة ${vis + 1} من ${cards.length}`; }
      }
      [...dots.children].forEach((d, k) => d.classList.toggle('on', t >= 0 && k <= i));
    };
    const tick = setInterval(paint, 30);
    return (c) => {
      const v = c.view; ready = v.readyAt;
      if (!dots.children.length) dots.append(...Array.from({ length: v.total }, () => h('i')));
      if (v.show && !cards) { cards = v.show.seq.map((id) => h('div', { class: 'tdk-big' }, draw(id))); slot.append(...cards); show = v.show; } else if (!v.show) text.textContent = 'ركز! احفظ ترتيب البطاقات';
      paint();
    };
  }

  /** لوحة الترتيب: كل ضغطة تحط البطاقة في الخانة الذهبية، والضغط على خانة مليانة يرجعها */
  function ordering(root, v0) {
    const N = v0.total, hand = [...v0.me.hand]; let now = Math.max(0, hand.indexOf(null)), wait = null, sent = JSON.stringify(hand), over = false;
    const seq = hand.map((_, i) => h('button', { type: 'button', class: 'tdk-s1', 'aria-label': `الخانة ${i + 1}`, onclick: () => slot(i) }));
    const cards = v0.me.deck.map((id) => h('button', { type: 'button', class: 'tdk-c', 'data-id': id, 'aria-label': 'بطاقة', onclick: () => tap(id) }, draw(id), h('span', { class: 'tdk-n' })));
    const done = h('button', { type: 'button', class: 'btn btn--primary', onclick: () => { if (!hand.includes(null)) push(true); } }, J.icon('check'), 'خلصت');
    const bar = h('div', { class: 'tdk-bar' }, secs(v0.endsAt, v0.length), h('div', { class: 'pbar', 'data-deadline': v0.endsAt, 'data-total': v0.length }, h('i')), done);
    root.append(h('div', { class: 'tdk-play' }, bar, h('div', { class: 'tdk-seq' }, seq), h('div', { class: 'tdk-grid' }, cards)));
    setTimeout(() => { if (bar.isConnected && document.body.dataset.device !== 'pc') bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80);

    const push = (fin) => { clearTimeout(wait); wait = null; const s = JSON.stringify(hand); if (over || (s === sent && !fin)) return; sent = s; if (fin) over = true; J.act('order', { order: hand, done: !!fin }); };
    const later = () => { if (!wait) wait = setTimeout(() => push(false), 600); };
    const free = () => { const k = hand.indexOf(null, now); now = k >= 0 ? k : hand.indexOf(null); };
    function changed() {
      const empty = hand.flatMap((x, i) => (x ? [] : [i]));
      if (empty.length === 1) { hand[empty[0]] = v0.me.deck.find((x) => !hand.includes(x)); }       // آخر بطاقة ما لها إلا مكان واحد
      free(); paint(); later();
    }
    function tap(id) {
      if (over || skip) return;
      const at = hand.indexOf(id);
      if (at >= 0) { hand[at] = null; now = at; J.sfx.play('tap'); paint(); later(); return; }
      if (now < 0) return;
      hand[now] = id; J.sfx.play('pop'); changed();
    }
    function slot(i) { if (over || skip) return; J.sfx.play('tap'); if (hand[i]) { hand[i] = null; later(); } now = i; paint(); }
    function paint() {
      seq.forEach((el, i) => {
        const id = hand[i], k = (id || '-') + (i === now);
        if (el.__k === k) return; el.__k = k;
        el.className = 'tdk-s1' + (el.classList.contains('over') ? ' over' : '') + (id ? ' full' : i === now ? ' now' : ''); el.textContent = ''; el.append(id ? draw(id) : String(i + 1));
      });
      cards.forEach((el) => { const at = hand.indexOf(el.dataset.id); el.classList.toggle('used', at >= 0); el.lastChild.textContent = at >= 0 ? at + 1 : ''; });
      done.disabled = hand.includes(null);
    }
    /* السحب: من البطاقات أو من خانة مليانة إلى أي خانة. لو الخانة مليانة تتبادل أو ترجع القديمة لمكانها */
    let skip = false;
    const drop = (id, i) => {
      const from = hand.indexOf(id), old = hand[i];
      if (from === i) return;
      if (from >= 0) hand[from] = old || null;
      hand[i] = id; if (from < 0 || old === null) now = hand.indexOf(null, i); if (now < 0) now = hand.indexOf(null);
      J.sfx.play('pop'); changed();
    };
    function drag(el, getId) {
      el.addEventListener('pointerdown', (e) => {
        const id = getId(); if (over || !id || (e.pointerType === 'mouse' && e.button)) return;
        const x0 = e.clientX, y0 = e.clientY, lift = e.pointerType === 'mouse' ? 0 : 34; let ghost = null, hit = -1, w = 0;
        const spot = (x, y) => {                                           // أقرب خانة للبطاقة وهي مرفوعة
          let best = -1, d = 1e9;
          seq.forEach((s, i) => { const r = s.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), q = Math.hypot(dx, dy); if (q < d) { d = q; best = i; } });
          return d < 26 ? best : -1;
        };
        const move = (ev) => {
          if (ev.pointerId !== e.pointerId) return;
          const x = ev.clientX, y = ev.clientY - lift;
          if (!ghost) {
            if (Math.hypot(x - x0, ev.clientY - y0) < 9) return;
            w = Math.max(58, cards[0].getBoundingClientRect().width); ghost = h('div', { class: 'tdk-ghost', style: `width:${w}px;height:${w}px` }, draw(id)); document.body.append(ghost); el.classList.add('lift'); J.sfx.play('tap');
          }
          ev.preventDefault();
          ghost.style.transform = `translate(${x - w / 2}px,${y - w / 2}px) rotate(-4deg)`;
          const k = spot(x, y); if (k !== hit) { if (hit >= 0) seq[hit].classList.remove('over'); hit = k; if (k >= 0) seq[k].classList.add('over'); }
        };
        const stop = (ev) => {
          if (ev.pointerId !== e.pointerId) return;
          removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop);
          if (!ghost) return;
          ghost.remove(); el.classList.remove('lift'); if (hit >= 0) seq[hit].classList.remove('over');
          skip = true; setTimeout(() => { skip = false; }, 60);            // الضغطة اللي تجي بعد السحب ما تنحسب
          if (ev.type === 'pointerup' && hit >= 0 && !over) drop(id, hit);
        };
        addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
      });
    }
    cards.forEach((el) => drag(el, () => el.dataset.id)); seq.forEach((el, i) => drag(el, () => hand[i]));

    const tick = setInterval(() => { if (!bar.isConnected) { clearInterval(tick); return; } if (v0.endsAt - J.now() < 350) push(false); }, 90);       // خلص الوقت: نرسل اللي وصل له
    paint();
    return () => {};
  }

  /** الإعادة: تطلع البطاقة اللي حطها، ثم صح مع صوت، أو غلط وتطلع الصورة الأصلية وجنبها اختياره */
  function replaying(root, v0, tv) {
    const { at, step } = v0.replay, hand = tv ? null : v0.me.hand, N = v0.total;
    const text = h('div', { class: 'h2 center' }, tv ? 'نشوف كم جبتوا' : 'نشوف كم جبت'), slot = h('div', { class: 'tdk-slot' }), dots = h('div', { class: 'tdk-dots big' }, Array.from({ length: N }, () => h('i')));
    const box = h('div', { class: 'tdk-stage' }, text, slot, dots); root.append(box);
    let i = -1, shown = false, hits = 0;
    const card = (cls, ...x) => { slot.textContent = ''; slot.append(h('div', { class: 'tdk-re ' + cls }, ...x)); };
    card('', h('span', { class: 'tdk-q' }, '؟'));
    const verdict = (k, quiet) => {
      const ok = tv || hand[k] === v0.seq[k];
      if (!tv) { if (ok) hits++; dots.children[k].className = ok ? 'ok' : 'no'; } else dots.children[k].className = 'on';
      if (quiet) return;
      if (tv) { card('in', draw(v0.seq[k])); J.sfx.play('pop'); return; }
      J.sfx.play(ok ? 'correct' : 'wrong');
      if (ok) card('ok', draw(v0.seq[k]), h('span', { class: 'tdk-tag' }, J.icon('check')));
      else card('no', draw(v0.seq[k]), h('span', { class: 'tdk-tag' }, J.icon('x')), h('span', { class: 'tdk-mine' }, hand[k] ? draw(hand[k]) : h('small', null, 'فاضية')));
      text.textContent = ok ? `صح! معك ${hits}` : hand[k] ? 'كانت هذي، والصغيرة اختيارك' : 'كانت هذي، وتركتها فاضية';
    };
    const paint = () => {
      if (!box.isConnected) { clearInterval(tick); return; }
      const t = J.now() - at, k = Math.min(N - 1, Math.floor(t / step));
      if (t < 0) return;
      while (i < k) { if (i >= 0 && !shown) verdict(i, true); i++; shown = false; if (i === k && !tv) { card('in', hand[i] ? draw(hand[i]) : h('span', { class: 'tdk-q' }, '؟')); text.textContent = `الخانة ${i + 1}`; } }
      if (!shown && t - i * step >= (tv ? 0 : step * 0.34)) { shown = true; if (tv) text.textContent = `البطاقة ${i + 1}`; verdict(i); }
    };
    const tick = setInterval(paint, 30); paint();
    return () => {};
  }

  /** الترتيب الصح، ومعه جواب اللاعب */
  const result = (v, hand) => h('div', { class: 'tdk-res' }, v.seq.map((id, i) => {
    const mine = hand && hand[i], ok = mine === id;
    return h('div', { class: hand ? (ok ? 'ok' : 'no') : '' }, draw(id), h('b', null, i + 1), hand ? h('small', { class: ok ? 'fine' : '' }, ok ? J.icon('check') : mine ? draw(mine) : '؟') : null);
  }));

  J.games.tadhkar = {
    guide: {
      goal: '12 بطاقة مرسومة تمر قدامك وحدة وحدة. احفظ ترتيبها، وبعدها رتبها من ذاكرتك.',
      steps: [
        { icon: 'eye', text: 'كل بطاقة تطلع ثانية وحدة بس، وما ترجع. ركز من أول وحدة!' },
        { icon: 'hand', text: 'بعدها تطلع البطاقات ملخبطة وعندك 20 ثانية. اضغطها بالترتيب، أو اسحب أي بطاقة وحطها على الرقم اللي تبيه.' },
        { icon: 'refresh', text: 'ابدا باللي تذكره، حتى لو كان آخر رقم. وغلطت؟ اضغط البطاقة ترجع، أو اسحبها لرقم ثاني.' },
      ],
      win: 'كل بطاقة بمكانها الصح بنقطة. جبت 12 من 12؟ ذاكرتك فولاذ.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      const m = role === 'player' && v.me;
      if (v.stage === 'ready') return { text: 'ركزوا، البطاقات جاية', icon: 'eye', mine: !!m };
      if (v.stage === 'show') return { text: 'احفظ الترتيب!', icon: 'eye', mine: !!m };
      if (v.stage === 'replay') return { text: m ? 'نشوف كم جبت' : 'نشوف كم جبتوا', icon: 'eye' };
      if (m) return m.done ? { text: 'خلصت! ننتظر الباقين', icon: 'hourglass' } : { text: 'رتبها مثل ما طلعت', sub: 'اضغط أو اسحب', icon: 'hand', mine: true };
      return { text: 'اللاعبين يرتبون البطاقات', icon: 'hourglass' };
    },

    player(root, ctx) {
      const v = ctx.view; if (!v || !v.me) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(h('div', { class: 'tdk-play' }, h('div', { class: 'win-banner stage-in', style: 'font-size:26px' }, J.icon(v.me.score === v.total ? 'crown' : 'target'), v.me.score === v.total ? 'كلها صح! ذاكرة فولاذ' : `جبت ${v.me.score} من ${v.total}`), h('div', { class: 'center muted' }, 'هذا الترتيب الصح، والمربع الصغير فوق هو اختيارك'), result(v, v.me.hand))); return () => {}; }, ctx); return; }
      if (v.stage === 'replay') { J.mountKeyed(root, 'replay', () => replaying(root, v, false), ctx); return; }
      if (v.stage === 'order' && !v.me.done) { J.mountKeyed(root, 'order' + v.endsAt, () => ordering(root, v), ctx); return; }
      if (v.stage === 'order') {
        J.mountKeyed(root, 'wait', () => {
          const box = h('div'); root.append(h('div', { class: 'tdk-play' }, h('div', { class: 'card center' }, h('div', { class: 'h2' }, 'وصل ترتيبك'), h('div', { class: 'muted' }, 'النتيجة تطلع لما يخلص الكل'), secs(v.endsAt, v.length)), box));
          return (c) => { box.textContent = ''; box.append(men(c.view)); };
        }, ctx); return;
      }
      J.mountKeyed(root, 'show', () => showing(root), ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      const wrap = (...x) => { const el = h('div', { class: 'tdk-tv' }, ...x); root.append(el); return el; };
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { wrap(h('div', { class: 'h2' }, 'الترتيب الصح'), result(v, null)); return () => {}; }, ctx); return; }
      if (v.stage === 'order') {
        J.mountKeyed(root, 'order', () => { const box = h('div'); wrap(secs(v.endsAt, v.length), h('div', { class: 'h2' }, 'رتبوها مثل ما طلعت'), box); return (c) => { box.textContent = ''; box.append(men(c.view)); }; }, ctx); return;
      }
      if (v.stage === 'replay') { J.mountKeyed(root, 'replay', () => replaying(wrap(), v, true), ctx); return; }
      J.mountKeyed(root, 'show', () => showing(wrap()), ctx);
    },
  };
})();
