#include <array>
#include <cmath>
#include <fstream>
#include <iostream>
#include <vector>
#include <algorithm>
#include <cstdint>
constexpr int NX=221,NY=101,CX=57,CY=50,R=12,N=NX*NY;
constexpr double U=.07,TAU=.545,PI=3.141592653589793;
constexpr int X[9]={0,1,0,-1,0,1,-1,-1,1},Y[9]={0,0,1,0,-1,1,1,-1,-1},O[9]={0,3,4,1,2,7,8,5,6};
constexpr double W[9]={4./9,1./9,1./9,1./9,1./9,1./36,1./36,1./36,1./36};
using Cell=std::array<float,9>;
Cell equilibrium(double r,double u,double v){Cell z;double s=u*u+v*v;for(int q=0;q<9;q++){double d=X[q]*u+Y[q]*v;z[q]=W[q]*r*(1+3*d+4.5*d*d-1.5*s);}return z;}
int main(){
 std::vector<Cell> a(N),b(N);std::vector<uint8_t> solid(N);std::vector<std::array<int,9>> to(N);
 for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=y*NX+x;solid[i]=(x-CX)*(x-CX)+(y-CY)*(y-CY)<=R*R;
  const double dx=x-CX-19,dy=y-CY-4; a[i]=equilibrium(1,U,.021*std::exp(-(dx*dx+dy*dy)/110));
  for(int q=0;q<9;q++)to[i][q]=(x+X[q]<0||x+X[q]>=NX)?-1:((y+Y[q]+NY)%NY)*NX+x+X[q];}
 std::ofstream vel("simulation/velocity.bin",std::ios::binary), tab("simulation/force.csv");
 tab<<"step,T,Cd,Cy\n";
 double dxF=0,dyF=0,scale=.5*U*U*(2*R); const auto inlet=equilibrium(1,U,0);
 for(int step=1;step<=20800;step++){
 double fx=0,fy=0;
 for(int i=0;i<N;i++){if(solid[i])continue;const auto& f=a[i];double r=0; for(float k:f)r+=k;
 if(!std::isfinite(r)||r<.5||r>1.5){std::cerr<<"unstable "<<step<<" "<<r<<"\n";return 1;}
 const double u=(f[1]-f[3]+f[5]-f[6]-f[7]+f[8])/r,v=(f[2]-f[4]+f[5]+f[6]-f[7]-f[8])/r;
 const auto e=equilibrium(r,u,v);
 for(int q=0;q<9;q++){const float post=f[q]+(e[q]-f[q])/TAU;int j=to[i][q];if(j<0)continue;
  if(solid[j]){b[i][O[q]]=post;fx+=2*post*X[q];fy+=2*post*Y[q];}
  else b[j][q]=post;
 }}
 for(int y=0;y<NY;y++){b[y*NX]=inlet; b[y*NX+NX-1]=b[y*NX+NX-2];}
 a.swap(b);dxF+=fx;dyF+=fy;
 if(step%30==0){
  if(step>=12000){
    tab<<step<<","<<(step-12000)*U/(2*R)<<","<<dxF/(30*scale)<<","<<dyF/(30*scale)<<"\n";
    for(int y=0;y<NY;y+=2)for(int x=0;x<NX;x+=2){
      int i=y*NX+x;auto f=a[i];double r=0;for(float k:f)r+=k;
      double u=(f[1]-f[3]+f[5]-f[6]-f[7]+f[8])/r,v=(f[2]-f[4]+f[5]+f[6]-f[7]-f[8])/r;
      auto quant=[](double k){return int8_t(std::clamp(std::lround(k/U*62),-127L,127L));};
      int8_t z[]={solid[i]?int8_t(0):quant(u),solid[i]?int8_t(0):quant(v)};vel.write((char*)z,2);
    }
  }
  dxF=dyF=0;
 }
 if(step%4000==0)std::cerr<<"step "<<step<<"\n";
 }
}
