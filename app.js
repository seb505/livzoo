document.getElementById("year").textContent=new Date().getFullYear();
const search=document.getElementById("search");
const clear=document.getElementById("clear");
const cards=[...document.querySelectorAll(".category")];
const empty=document.getElementById("empty");
function filterCategories(){const q=search.value.trim().toLocaleLowerCase("fr");let shown=0;for(const card of cards){const match=(card.dataset.search+" "+card.innerText).toLocaleLowerCase("fr").includes(q);card.hidden=!match;if(match)shown++;}empty.hidden=shown!==0;}
search.addEventListener("input",filterCategories);
clear.addEventListener("click",()=>{search.value="";filterCategories();search.focus();});
if("serviceWorker"in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("Service worker indisponible",error)));}
