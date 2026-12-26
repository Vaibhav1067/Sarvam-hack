#!/bin/bash
# sheet.sh dir out cols width
n=$(ls $1/*.jpg | wc -l); c=$3; r=$(( (n + c - 1) / c )); i=0; rm -rf pick; mkdir pick; for f in $(ls $1/*.jpg | sort); do i=$((i+1)); cp $f pick/$(printf %03d $i).jpg; done
./node_modules/ffmpeg-static/ffmpeg.exe -y -v error -framerate 1 -i pick/%03d.jpg -vf "scale=$4:-1,tile=${c}x${r}:padding=6" -frames:v 1 $2
