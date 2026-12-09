#include <array>
#include <cmath>
#include <fstream>
#include <iostream>
#include <vector>
#include <algorithm>
#include <cstdint>
constexpr int NX=221,NY=101,CX=57,R=12,N=NX*NY,D=2*R;
constexpr double U=.07,TAU=.545,mstar=12,mass=mstar*D*D, PI=3.14159265358979323846;
constexpr int X[9]={0,1,0,-1,0,1,-1,-1,1},Y[9]={0,0,1,0,-1,1,1,-1,-1};
constexpr double W[9]={4./9,1./9,1./9,1./9,1./9,1./36,1./36,1./36,1./36};
using Cell=std::array<float,9>;
Cell eq(double r,double u,double v){Cell z;double s=u*u+v*v;for(int q=0;q<9;q++){double d=X[q]*u+Y[q]*v;z[q]=W[q]*r*(1+3*d+4.5*d*d-1.5*s);}return z;}
int main(int argc,char** argv){
 const bool fixed=argc>1;double cy=50, vb=0;constexpr double Cscale=.5*U*U*D;
 std::vector<Cell> a(N),b(N);std::vector<std::array<int,9>> to(N);
 for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=y*NX+x;double dx=x-CX-19,dy=y-54;a[i]=eq(1,U,.021*std::exp(-(dx*dx+dy*dy)/110));for(int q=0;q<9;q++)to[i][q]=(x+X[q]<0||x+X[q]>=NX)?-1:((y+Y[q]+NY)%NY)*NX+x+X[q];}
 auto name=fixed?"simulation/mobile-control.csv":"simulation/mobile-force.csv";
 std::ofstream vin(fixed?"/dev/null":"simulation/mobile-velocity.bin",std::ios::binary),tab(name);
 tab<<"step,T,Cd,Cy,YD,vyU,fy_inst\n";
 double Fx=0,Fy=0;auto inlet=eq(1,U,0);
 for(int step=1;step<=20800;step++){
 double fx=0,fy=0;
 for(int i=0;i<N;i++){const auto& f=a[i];double r=0; for(float z:f)r+=z;
 if(!std::isfinite(r)||r<.65||r>1.35){std::cerr<<"unstable "<<step<<" density "<<r<<"\n";return 1;}
 double u=(f[1]-f[3]+f[5]-f[6]-f[7]+f[8])/r,v=(f[2]-f[4]+f[5]+f[6]-f[7]-f[8])/r;
 const auto e=eq(r,u,v);const int dx=i%NX-CX;const double dy=i/NX-cy;
 if(std::abs(dx)<=R+2&&std::abs(dy)<=R+2){
  const double a=(R+1.25-std::sqrt(dx*dx+dy*dy))/2.5;
  if(a>0){
   const double k=std::min(1.,a), w=.62*k*k*(3-2*k);
   // Exact-difference forcing: impose a fraction of the local rigid-body velocity.
   // Reaction on the body is the negative of that change in fluid momentum.
   const double du=-w*u,dv=w*(vb-v);const auto ef=eq(r,u+du,v+dv);
   fx-=r*du;fy-=r*dv;
   for(int q=0;q<9;q++){const int j=to[i][q];if(j>=0)b[j][q]=f[q]+(e[q]-f[q])/TAU+ef[q]-e[q];}continue;
  }
 }
 for(int q=0;q<9;q++){const int j=to[i][q];if(j>=0)b[j][q]=f[q]+(e[q]-f[q])/TAU;}
 }
 for(int y=0;y<NY;y++){b[y*NX]=inlet;b[y*NX+NX-1]=b[y*NX+NX-2];}
 a.swap(b);Fx+=fx;Fy+=fy;
 if(!fixed&&step>12000){cy+=vb+.5*fy/mass;vb+=fy/mass;}
 if(cy<19||cy>81){std::cerr<<"domain limit "<<step<<" center "<<cy<<"\n";return 2;}
 if(step%30==0){
  if(step>=12000){
   tab<<step<<","<<(step-12000)*U/D<<","<<Fx/(30*Cscale)<<","<<Fy/(30*Cscale)<<","<<(cy-50)/D<<","<<vb/U<<","<<fy<<"\n";
   if(!fixed)for(int y=0;y<NY;y+=2)for(int x=0;x<NX;x+=2){
    auto f=a[y*NX+x];double r=0;for(float z:f)r+=z;double u=(f[1]-f[3]+f[5]-f[6]-f[7]+f[8])/r,v=(f[2]-f[4]+f[5]+f[6]-f[7]-f[8])/r;
    auto quant=[](double z){return int8_t(std::clamp(std::lround(z/U*62),-127L,127L));};
    int8_t z[]={quant(u),quant(v)};vin.write((char*)z,2);
   }
  }
  Fx=Fy=0;
 }
 }
 std::cout<<(fixed?"fixed control":"coupled motion")<<" completed. Final y/D="<<(cy-50)/D<<"\n";
}
