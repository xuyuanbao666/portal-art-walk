// Reuse the production welded-adjacency and transverse-cut tests, operating
// only on the actual reduced vertices sent by test-data.mjs on standard input.
#define main unused_high_detail_program
#include "../../../Portal/tools/weave5/contact.cpp"
#undef main
#include <fcntl.h>
#include <io.h>
template<class T>static void input(T* dest,size_t n=1){
 if(fread(dest,sizeof(T),n,stdin)!=n)throw runtime_error("Short mobile input");
}
int main() try{
 _setmode(_fileno(stdin),_O_BINARY);
 int clips;input(&clips);
 if(clips!=12)throw runtime_error("Missing mobile clips");
 cout<<"room,frame60,a,b,cuts,v0,v1,whereX,whereY,whereZ\n";
 for(int i=0;i<clips;i++){
   int count,room,panels;input(&room);input(&count);input(&panels);
   if(room!=i||panels>NUM||count>4200)throw runtime_error("Unexpected mobile sequence");
   Surface geometry[NUM];
   vector<int> order;
   float minimum=1000.f;int minIndex=-1;int minHand=-1;
   for(int j=0;j<panels;j++){
      int id,n,m;input(&id);input(&n);input(&m);
      if(n<=0||n>60000||id>=NUM||m<=0||m>50000)throw runtime_error("Bad mobile mesh");
      order.push_back(id);
      auto& s=geometry[id];s.verts.resize(n);s.tri.resize(m);
      vector<V> origin(n);vector<uint16_t> vv(n);
      input(origin.data(),n);input(vv.data(),n);input(s.tri.data(),m);
      for(int k=0;k<n;k++){s.verts[k].p=origin[k];s.verts[k].uv[1]=vv[k];}
      for(const auto& tri:s.tri)for(int k:tri.i)if(k<0||k>=n)throw runtime_error("Missing local vertex");
      s.build(id);
   }
   for(int f=0;f<count;f++){
      int at;input(&at);
      V sun{};float radius=0;
      if(room==8){input(&sun);input(&radius);sun*=1000.f;radius*=1000.f;}
      for(int id:order){
         auto& mesh=geometry[id];input(mesh.pos.data(),mesh.n);
         for(auto& p:mesh.pos){
           p*=1000.f;
           if(!isfinite(p.x)||!isfinite(p.y)||!isfinite(p.z))throw runtime_error("Bad mobile vertex");
         }
         mesh.refit();
      }
      if(room==8)for(int side:{10,11}){
        auto& hand=geometry[side];
        for(const Tri& tri:hand.tri){
          auto& p=hand.pos;
          const float gap=sqrtf(pointTriangle({{sun,p[tri[0]],p[tri[1]],p[tri[2]]}}).distance2())-radius;
          if(gap<minimum){minimum=gap;minIndex=at;minHand=side;}
        }
      }
      for(int a=0;a<3;a++)for(int b:order){
         if(b<a)continue;
         int n=0;V avg={};float v0=1,v1=0;
         geometry[a].collide(geometry[b],0,[&](const Surface& m,Tri x,const Surface& q,Tri y){
           V cross;
           if(!crossed(m,x,q,y,cross))return;
           n++;avg+=cross;
           for(int k:x.i){v0=min(v0,m.T(k));v1=max(v1,m.T(k));}
         });
         if(n)cout<<room<<','<<at<<','<<a<<','<<b<<','<<n<<','<<v0<<','<<v1<<','<<avg*(1.f/n)<<'\n';
      }
   }
   if(room==8)cerr<<"Solar gap "<<minimum<<" mm at "<<minIndex<<" hand "<<minHand<<endl;
 }
 return 0;
}catch(const exception& e){cerr<<e.what()<<endl;return 2;}
