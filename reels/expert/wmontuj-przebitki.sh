#!/bin/bash
# cut.sh <reel.mp4> <out.mp4> <broll.mp4:at:offset> ...  — lays 2.4 s b-roll cutaways over the scene area of a reel
in=$1; out=$2; shift 2; D=2.4
ins=(-i "$in" -loop 1 -i "$(dirname "$0")/mask.png"); fc=""; last="[0:v]"; n=2
for spec in "$@"; do IFS=: read clip at off <<<"$spec"
  ins+=(-ss "$off" -t $D -i "$clip")
  fc+="[$n:v]fps=30,scale=1080:1920,crop=1080:1270:0:120,format=rgb24[b$n];[1:v]format=gray,trim=duration=$D[m$n];[b$n][m$n]alphamerge,fade=t=in:st=0:d=0.3:alpha=1,fade=t=out:st=$(echo "$D-0.3"|bc):d=0.3:alpha=1,setpts=PTS+$at/TB[o$n];${last}[o$n]overlay=0:0:eof_action=pass[v$n];"
  last="[v$n]"; n=$((n+1))
done
ffmpeg -v error -y "${ins[@]}" -filter_complex "${fc%;}" -map "$last" -map 0:a -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -ar 44100 -ac 2 -b:a 192k -shortest "$out"
