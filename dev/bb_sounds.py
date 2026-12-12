import numpy as np, subprocess, os
from scipy import signal
SR=44100; rng=np.random.default_rng(7); OUT='/home/claude/bbsnd'
def n(t): return int(t*SR)
def env(L,a,d,s=0.0):
    e=np.ones(L); A=n(a); e[:A]=np.linspace(0,1,A) if A else 1
    D=max(1,L-A); e[A:]=np.exp(-np.arange(D)/(d*SR))*(1-s)+s; return e
def bp(x,lo,hi,o=2): b,a=signal.butter(o,[lo/(SR/2),hi/(SR/2)],'band'); return signal.lfilter(b,a,x)
def lp(x,f,o=2): b,a=signal.butter(o,f/(SR/2)); return signal.lfilter(b,a,x)
def hp(x,f,o=2): b,a=signal.butter(o,f/(SR/2),'high'); return signal.lfilter(b,a,x)
def ir(t60,pre=0.012,bright=4000,stereo=0):
    L=n(t60); t=np.arange(L)/SR; r=rng.standard_normal(L)*np.exp(-6.9*t/t60); r=lp(r,bright); r[:n(pre)]=0; return r/np.sqrt((r**2).sum())
def verb(x,t60=1.6,mix=.25,bright=4000):
    w=signal.fftconvolve(x,ir(t60,bright=bright))[:len(x)+n(t60)]; d=np.pad(x,(0,len(w)-len(x))); return d*(1-mix)+w*mix*3
def save(name,x,peak=.9,loop=False):
    x=x/ (np.max(np.abs(x))+1e-9)*peak
    p=f'{OUT}/{name}.wav'; import wave; w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-ac','1','-b:a','96k',f'{OUT}/{name}.mp3'],check=True)

# ball bounce on hardwood: body thump (~110Hz falling) + leather slap + floor ring, gym reverb
def bounce(v=1.0):
    L=n(.5); t=np.arange(L)/SR
    f=95+40*np.exp(-t*60); body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*28)
    slap=bp(rng.standard_normal(L),900,3500)*np.exp(-t*160)*.5
    ring=(np.sin(2*np.pi*620*t)*.12+np.sin(2*np.pi*1340*t)*.05)*np.exp(-t*45)
    return verb((body+slap+ring)*v,1.3,.18,3500)
save('bb_bounce',bounce())
# swish: soft net whoosh, nylon rustle
L=n(.9); t=np.arange(L)/SR
sw=bp(rng.standard_normal(L),1800,7000)*np.exp(-((t-.12)/.09)**2)
rust=hp(rng.standard_normal(L),3000)*(np.exp(-((t-.2)/.15)**2))*.6*(1+.5*np.sin(2*np.pi*23*t))
save('bb_swish',verb(sw+rust,1.2,.15,6000),.75)
# rim clank: inharmonic steel partials
L=n(1.4); t=np.arange(L)/SR; cl=np.zeros(L)
for f,a,d in [(523,1,5),(1190,.7,7),(1876,.5,9),(2731,.35,12),(3650,.25,15),(287,.5,6)]: cl+=a*np.sin(2*np.pi*f*t+rng.random()*6)*np.exp(-t*d)
cl+=bp(rng.standard_normal(L),2000,6000)*np.exp(-t*80)*.6
save('bb_rim',verb(cl,1.4,.2,5000),.8)
# arena buzzer: harsh square ~ 400Hz with second tone, 1.3s
L=n(1.3); t=np.arange(L)/SR
bz=signal.square(2*np.pi*392*t)*.6+signal.square(2*np.pi*587*t)*.35; bz=lp(bz,3500)*env(L,.01,4,1.0); bz[n(1.2):]*=np.linspace(1,0,L-n(1.2))
save('bb_buzzer',verb(bz,1.8,.25,3000),.7)
# sneaker squeaks: rubber chirp with FM
def squeak(f0,f1,dur):
    L=n(dur); t=np.arange(L)/SR; f=np.linspace(f0,f1,L)+120*np.sin(2*np.pi*38*t)
    s=np.sin(2*np.pi*np.cumsum(f)/SR)+.35*np.sin(2*np.pi*2*np.cumsum(f)/SR); e=np.sin(np.pi*np.clip(t/dur,0,1))**.6
    return verb(s*e*.6+bp(rng.standard_normal(L),2500,6000)*e*.15,1.0,.2,6000)
save('bb_squeak1',squeak(2300,2900,.16),.45); save('bb_squeak2',squeak(3100,2500,.22),.45)

# crowd: vocal babble (many voices with moving formants) + claps, indoor reverb
VOW=[(730,1090,2440),(270,2290,3010),(300,870,2240),(530,1840,2480),(570,840,2410),(660,1720,2410)]
def voice(L,f0,energy,shout=0):
    t=np.arange(L)/SR; vib=1+.02*np.sin(2*np.pi*rng.uniform(4,7)*t)+ .04*shout*np.sin(2*np.pi*.6*t)
    ph=np.cumsum(f0*vib)/SR; src=signal.sawtooth(2*np.pi*ph)*.6+rng.standard_normal(L)*(.25+.3*shout)
    seg=n(rng.uniform(.12,.3)); out=np.zeros(L); i=0
    while i<L:
        F=VOW[rng.integers(len(VOW))]; j=min(L,i+seg); w=np.hanning(j-i)
        y=sum(bp(src[i:j],max(80,f*0.85),min(SR/2-100,f*1.15),1)*g for f,g in zip(F,(1,.6,.3)))
        out[i:j]+=y*w; i+=seg//2
    gate=(rng.random(L//2000+2)<energy).astype(float); gate=np.repeat(gate,2000)[:L]; gate=lp(gate,6)
    return out*np.clip(gate,0,1)
def claps(L,rate):
    out=np.zeros(L); k=int(rate*L/SR)
    for _ in range(k):
        p=rng.integers(0,L-n(.05)); m=n(.04); c=bp(rng.standard_normal(m),900,3800)*np.exp(-np.arange(m)/SR*90)
        out[p:p+m]+=c*rng.uniform(.3,1)
    return out
def crowd(dur,nv,energy,shout,clap):
    L=n(dur); x=np.zeros(L)
    for k in range(nv): x+=voice(L,rng.uniform(110,300),energy,shout)*rng.uniform(.3,1)
    x+=claps(L,clap)*.5 if clap else 0
    x+=lp(rng.standard_normal(L),500)*.25  # room rumble
    return verb(x,2.2,.45,3500)
bed=crowd(14,36,.55,0,25)
# seamless loop: crossfade tail into head
cf=n(1.5); bed=bed[:n(14)]; head=bed[:cf]*np.linspace(0,1,cf); bed[-cf:]=bed[-cf:]*np.linspace(1,0,cf)+head; bed=bed[cf:]
save('bb_arena',bed,.6)
# score cheer: swell with shouts and applause, 4.5s
L=n(4.5); t=np.arange(L)/SR; ch=crowd(4.5,46,.95,1,180)[:L]
ch*=np.clip(np.minimum(t/.35,1)*np.exp(-np.maximum(t-1.6,0)*.8),0,1)
save('bb_cheer',ch,.9)
# big roar for a three-pointer, 6s, with horn blast at start
L=n(6); t=np.arange(L)/SR; ro=crowd(6,60,1,1.4,260)[:L]*np.clip(np.minimum(t/.25,1)*np.exp(-np.maximum(t-2.4,0)*.7),0,1)
horn=lp(signal.sawtooth(2*np.pi*233*t)+.7*signal.sawtooth(2*np.pi*293.7*t)+.5*signal.sawtooth(2*np.pi*349*t),2500)*env(L,.03,.6)*(t<1.1)
save('bb_three',ro+horn*.35,.95)
print('ok')
