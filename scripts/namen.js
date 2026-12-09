// Vornamen zur Erkennung, ob eine Praxis von einer Frau geführt wird.
// Kleingeschrieben und ohne Akzente (ä → a, ş → s usw.), so wie normalize() in osm-import.js.
// Bewusst ohne Namen, die in Österreich oft für beide Geschlechter vorkommen.

const WEIBLICH = `
adele adelheid adriana agathe agnes aida aileen aisha aleksandra alena alexandra alice alicja alina aline alma almira alexa
amalia amel amela amila amina amira ana anastasia andrea andreja aneta angela angelika anika anita anja anka anke ann anna annamaria
anne annemarie anneliese annette antje antonia anya arijana asja asli asiye asma astrid aurelia aylin ayse aysel aysegul ayten azra
barbara beata beate belinda belma berna betul bettina bianca biljana birgit birgitta birgul bozena branka brigitta brigitte burcu busra
camilla carina carla carmen carola caroline cathrin cecilia celine cemile charlotte christa christiane christina christine cigdem
claudia cornelia corinna dagmar dajana dalia dana daniela danijela daria darija dejana denise derya diana dijana dilara dilek dina
dora doris dorothea dragana dunja ebru edina edita edith eda ela elena eleni elfriede elif elisa elisabeth eliza elke ella ellen elma
elvira elzbieta emel emilia emina emine emily emma erika esma esra ester esther eva evelin evelyn ewa fadime fahriye farah fatima
fatma feride ferida filiz franziska frida friederike gabriela gabriele galina gamze gerda gertrude gisela gizem gordana greta gudrun
gul gulay gulsen gulten habiba hacer hadice hafsa hajra halime halina hana hanife hanna hannah hannelore hatice havva hayriye hedwig
heidemarie heike helena helene helga henrike herta hilal hilde hildegard hulya ida ilona ilse ines inge ingeborg ingrid irena irene irina iris
irma isabel isabella isabelle iva ivana jacqueline jadranka jana janina jasmin jasmina jelena jennifer jessica johanna jolanta josefine
judith julia juliana julie jutta karin karina karolina katalin katarina katarzyna katharina kathrin katja katrin kerstin kinga klara
kristina kristin larissa laura lea lejla lena leonie lidija liliana lilli lina linda lisa lorena luisa lucia lucija lydia madlen magdalena
maja malgorzata manuela mara marcela mareike margarete margarethe margit margot maria mariam marianne marie marija marina marion marlene
marta martina maryam mascha melanie melek melisa melissa meliha merima merve michaela milena milica mira mirela miriam mirjana monika
nada nadia nadine nadja naila najla natalia natalie natasa natascha nazan nergis nermina nesrin nevenka nicole nihal nika nina nora
nurcan olga olivia ozlem paola patricia paula paulina pauline petra pia rabia rahel ramona rana renata renate ria rosa rosemarie
roswitha ruth sabina sabine sabrina sadia safiye saida sandra sara sarah selma semra senada senka seval sevgi sibel silke silvia simona
simone snezana sofia sofie sonja stefanie stephanie susanne suzana svetlana sylvia tamara tanja tatjana teresa theresa theresia tijana
tina ulrike ursula valentina valerie vanessa vera verena veronika vesna victoria viktoria vildan violeta vivien waltraud wiebke yasemin
yasmin yeliz yesim yildiz yvonne zahra zehra zeynep zilha zlata zorica zuzana zeliha zubeyde sevim songul nurten feyza hulya kubra
shirin parisa mahsa maryam fereshteh nasrin roya leila layla samira yasmina hiba rania noor nour aya reem huda lamia salma
`;

const MAENNLICH = `
abdul abdullah adam adem adnan adrian ahmad ahmed ahmet ali alexander alexandar alfred ali amir anton antonio armin arnold arthur
aleksandar ales alois andreas andre andrej andrija bernd bernhard bilal boris branko bruno burak christian christoph claus
cem daniel danijel darko david davor dejan denis dennis dieter dietmar dimitri dominik dragan dusan edin edmund eduard elias emil
emir emre engin enver erich erik ernst erwin eugen fabian felix ferdinand filip florian franz friedrich fritz georg gerald gerhard
gernot goran gottfried gregor gunther gunter gustav hakan hamid hannes hans harald hasan heinrich heinz helmut helmuth herbert hermann
horst hubert hugo hussein ibrahim igor ilija ismail ivan ivica jakob jan jens joachim johann johannes jonas josef jovan jurgen kamil
karl karsten kemal klaus konrad konstantin kurt lars leopold levent lorenz lothar ludwig lukas manfred marcel marco marek mario marius
markus martin matthias max maximilian mehmet mesut michael milan milos mirko mohamed mohammad mohammed muhammad mustafa nenad nikola
nikolaus norbert oliver omer oskar otto patrick paul peter philipp ralf rainer reinhard rene richard robert roland rudolf samir
sebastian sefer selim sergej sinisa slobodan stefan stephan sven thomas thorsten tobias tomas tomislav uwe valentin vladimir walter
werner wilhelm wolfgang yusuf zoran zeljko ferhat murat serkan volkan tarik hamza reza mahmoud omar khaled karim hossein
`;

function liste(text) {
  return new Set(text.split(/\s+/).map(function (s) { return s.trim(); }).filter(Boolean));
}

module.exports = { WEIBLICH: liste(WEIBLICH), MAENNLICH: liste(MAENNLICH) };
