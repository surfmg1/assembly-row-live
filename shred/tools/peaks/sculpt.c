// Sculpts every distant mountain into assets/peaks.glb. Build: gcc -O3 -march=native -ffast-math sculpt.c -lm -o /tmp/sculpt; run: sculpt out.glb [previewDir] [name ...]
#include "kit.h"
#include "pack.h"
#include "common.h"
#include "alps.h"
#include "west.h"
#include "asia.h"
#include "far.h"
typedef struct { const char *n; void (*fn)(void); f dist, wid; } Job;
static const Job J[] = { {"matterhorn", matterhorn, 3000, 3000}, {"halfDome", halfDome, 2600, 2300}, {"minarets", minarets, 3200, 4200}, {"k2", k2, 3400, 3600}, {"elCapitan", elCapitan, 2600, 2600}, {"yotei", yotei, 3500, 4200}, {"nangaParbat", nangaParbat, 3500, 5000}, {"maroonBells", maroonBells, 2800, 3000}, {"volcano", volcano, 2400, 2600}, {"exoSpires", exoSpires, 3000, 2900}, {"exoMassif", exoMassif, 3000, 3400}, {"trango", trango, 2800, 2700}, {"broadPeak", broadPeak, 3300, 3900}, {"yosemiteFalls", yosemiteFalls, 2200, 1900}, {"elkRange", elkRange, 3300, 4200}, {"annupuri", annupuri, 3000, 3400}, {"monteRosa", monteRosa, 3400, 4600}, {"pirPanjal", pirPanjal, 3500, 4800}, {"glacierCap", glacierCap, 3000, 4400}, {"sanGorgonio", sanGorgonio, 3300, 4600}, {"mammothCrest", mammothCrest, 2600, 3300}, {"bearLake", bearLake, 4200, 5000}, {"ridgeA", ridgeA, 3200, 4600}, {"ridgeB", ridgeB, 3200, 4600}, {"ridgeC", ridgeC, 3200, 4600}, {"foothills", foothills, 3000, 4600} };
int main(int c, char **v) { for (unsigned i = 0; i < sizeof J / sizeof *J; i++) { if (c > 3) { int ok = 0; for (int k = 3; k < c; k++) ok |= !strcmp(v[k], J[i].n); if (!ok) continue; } RS = 777 + i * 91; LN = 0; GX = GY = 1; RIVS = 0; HIGH[2] = 0; J[i].fn(); put(J[i].n); if (c > 2) { char b[300]; sprintf(b, "%s/%s-l.ppm", v[2], J[i].n); look(b, J[i].dist, 250, J[i].wid, (V){-.7, .45, .5}, 0); sprintf(b, "%s/%s-r.ppm", v[2], J[i].n); look(b, J[i].dist, 250, J[i].wid, (V){.75, .35, .3}, .35); } clearP(); } writeGlb(v[1]); return 0; }
