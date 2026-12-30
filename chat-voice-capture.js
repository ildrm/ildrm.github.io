// AudioWorklet outputs silence (no microphone playback) and transfers short PCM chunks.
class NexusMicrophone extends AudioWorkletProcessor {
  constructor(){super();this.buffer=new Float32Array(Math.round(sampleRate/10));this.offset=0;this.running=true;
    this.port.onmessage=({data})=>{if(data==='flush'&&this.running){this.running=false;this.flush();this.port.postMessage({type:'flushed'});}};}
  flush(){if(!this.offset)return;const a=this.buffer.slice(0,this.offset);this.offset=0;this.port.postMessage({type:'pcm',data:a},[a.buffer]);}
  process(inputs,outputs){
    for(const channel of outputs[0]||[])channel.fill(0);
    if(!this.running)return true;
    const channels=inputs[0]||[];if(!channels.length)return true;
    for(let i=0;i<channels[0].length;i++){
      let s=0;for(const c of channels)s+=c[i];this.buffer[this.offset++]=s/channels.length;
      if(this.offset===this.buffer.length)this.flush();
    }
    return true;
  }
}
registerProcessor('nexus-microphone',NexusMicrophone);
