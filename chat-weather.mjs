// Weather is an explicit opt-in tool. It never uses the user's device location or sends chats.
export function citySearchURL(city,language='en') {
  const name=String(city).trim();
  if(name.length<2||name.length>100)throw new Error('Enter a city name between 2 and 100 characters.');
  const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search=new URLSearchParams({name,count:'6',language:language==='fa'?'fa':'en',format:'json'});
  return url;
}
export function conditionsURL(place) {
  const latitude=Number(place?.latitude),longitude=Number(place?.longitude);
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw new Error('Invalid location.');
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),current:'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',timezone:'auto'});
  return url;
}
const codes={0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Depositing rime fog',51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',56:'Light freezing drizzle',57:'Dense freezing drizzle',61:'Slight rain',63:'Moderate rain',65:'Heavy rain',66:'Light freezing rain',67:'Heavy freezing rain',71:'Slight snow',73:'Moderate snow',75:'Heavy snow',77:'Snow grains',80:'Slight rain showers',81:'Moderate rain showers',82:'Violent rain showers',85:'Slight snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with slight hail',99:'Thunderstorm with heavy hail'};
export const describeCode=code=>codes[code]||'Conditions unavailable';
export function placeName(place) {
  return [...new Set([place.name,place.admin1,place.country].filter(s=>typeof s==='string'&&s.trim()))].join(', ');
}
export function parseCurrent(data) {
  const c=data?.current,u=data?.current_units;
  if(!c||!u||!Number.isFinite(c.temperature_2m)||typeof c.time!=='string')throw new Error('Current weather data is unavailable.');
  const value=(key)=>Number.isFinite(c[key])?String(c[key])+' '+String(u[key]||''):'Unavailable';
  return {temperature:value('temperature_2m'),feelsLike:value('apparent_temperature'),humidity:value('relative_humidity_2m'),wind:value('wind_speed_10m'),description:describeCode(c.weather_code),time:c.time.replace('T',' '),timezone:String(data.timezone||'local time')};
}
export function installWeatherUI() {
  const $=id=>document.getElementById(id);
  const el=Object.fromEntries(['weather-dialog','weather-open','weather-close','weather-form','weather-city','weather-status','weather-results','weather-report'].map(k=>[k,$(k)]));
  let controller=null;
  function abort(){controller?.abort();controller=null;}
  function status(s){el['weather-status'].textContent=s;}
  function line(tag,content,cls=''){const node=document.createElement(tag);node.textContent=content;if(cls)node.className=cls;return node;}
  async function get(url,signal){const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('Weather service returned HTTP '+r.status);return r.json();}
  function start(){abort();controller=new AbortController();return controller;}
  async function select(place){
    const job=start();el['weather-report'].hidden=true;status('Getting weather data…');
    try{
      const data=parseCurrent(await get(conditionsURL(place),job.signal));if(controller!==job)return;
      const link=document.createElement('a');link.href='https://open-meteo.com/';link.target='_blank';link.rel='noopener noreferrer';link.textContent='Weather data: Open-Meteo';
      el['weather-report'].replaceChildren(line('h4',placeName(place)),line('div',data.temperature,'weather-temperature'),line('p',data.description),line('p','Feels like '+data.feelsLike+' · Humidity '+data.humidity),line('p','Wind '+data.wind),line('p','Updated '+data.time+' ('+data.timezone+')'),link);
      el['weather-report'].hidden=false;status('');
    }catch(error){if(controller===job&&error.name!=='AbortError')status('Could not retrieve current weather. Please try again; no weather values were generated.');}
  }
  el['weather-open'].addEventListener('click',()=>{el['weather-dialog'].showModal();el['weather-city'].focus();});
  el['weather-close'].addEventListener('click',()=>el['weather-dialog'].close());
  el['weather-dialog'].addEventListener('close',()=>abort());
  el['weather-form'].addEventListener('submit',async e=>{
    e.preventDefault();const city=el['weather-city'].value.trim();
    const job=start();el['weather-results'].replaceChildren();el['weather-report'].hidden=true;
    status('Searching for matching cities…');
    try{
      const data=await get(citySearchURL(city,/[\u0600-\u06ff]/.test(city)?'fa':'en'),job.signal);if(controller!==job)return;
      const places=(Array.isArray(data.results)?data.results:[]).filter(p=>p.name&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
      status(places.length?'Choose the intended location.':'No matching city. Try another spelling or include the country.');
      for(const place of places){const button=line('button',placeName(place),'secondary-button');button.type='button';button.addEventListener('click',()=>select(place));el['weather-results'].append(button);}
    }catch(error){if(controller===job&&error.name!=='AbortError')status('City search failed. Check your connection and try again.');}
  });
  return {close(){if(el['weather-dialog'].open)el['weather-dialog'].close();else abort();}};
}
