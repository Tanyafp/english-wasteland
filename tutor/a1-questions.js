/* Questions with explicit Russian translations and evidence from a short text. */
window.A1_QUESTIONS={
 "a1-1-1":[
 ["How old is Max?","Сколько лет Максу?","Ten.",["Ten.","Six.","Eleven."],"I am ten."],
 ["Where are Max and Ann?","Где Макс и Энн?","At home.",["At home.","At school.","At work."],"We are at home."]
 ],
 "a1-1-2":[
 ["Who is Sam?","Кто такой Сэм?","A friend.",["A friend.","A teacher.","A brother."],"You are my friend."],
 ["Is the class big?","Класс большой?","No, it is small.",["No, it is small.","Yes, it is big.","It is at home."],"The class is small."]
 ],
 "a1-1-3":[
 ["Where is Mum?","Где мама?","At work.",["At work.","At school.","At home."],"She is at work."],
 ["How does Dad feel?","Как себя чувствует папа?","Tired.",["Tired.","Happy.","Cold."],"He is tired."]
 ],
 "a1-1-4":[
 ["Where are we?","Где мы?","At school.",["At school.","At home.","At work."],"We are at school."],
 ["What is the teacher like?","Какой учитель?","Kind.",["Kind.","Tired.","Small."],"Our teacher is kind."]
 ],
 "a1-2-1":[
 ["What colour is the bag?","Какого цвета сумка?","Blue.",["Blue.","Red.","Green."],"My bag is blue."],
 ["How many pens do I have?","Сколько у меня ручек?","Two.",["Two.","One.","Three."],"I have two pens."]
 ],
 "a1-2-2":[
 ["What colour is the bike?","Какого цвета велосипед?","Red.",["Red.","Blue.","Black."],"Your bike is red."],
 ["What do they have?","Что у них есть?","Helmets.",["Helmets.","Books.","Cats."],"They have helmets."]
 ],
 "a1-2-3":[
 ["Who has a cat?","У кого есть кот?","He does.",["He does.","She does.","They do."],"He has a cat."],
 ["Is the dog big?","Собака большая?","Yes, it is.",["Yes, it is.","No, it is not.","It is blue."],"Her dog is big."]
 ],
 "a1-2-4":[
 ["Who has soup?","У кого суп?","Mum.",["Mum.","Dad.","I do."],"Mum has soup."],
 ["What do I have?","Что есть у меня?","Rice.",["Rice.","Bread.","Soup."],"I have rice."]
 ]
};
for(let w=1;w<=2;w++){
 window.A1_QUESTIONS["a1-review-"+w]=[1,2,3,4].map(d=>window.A1_QUESTIONS["a1-"+w+"-"+d][0]);
}