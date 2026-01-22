const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

const uploadsDir = path.join(__dirname, '../../uploads');
const outputDir = path.join(__dirname, '../../output');

class AudioProcessor {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    fs.ensureDirSync(uploadsDir);
    fs.ensureDirSync(outputDir);
  }

  async combineAudioTracks(vocalPath, instrumentalPath, songId = null) {
    const outputId = songId || uuidv4();
    const outputFileName = `song_${outputId}.mp3`;
    const outputPath = path.join(outputDir, outputFileName);

    return new Promise((resolve, reject) => {
      console.log(`Combining audio tracks: ${vocalPath} + ${instrumentalPath}`);
      
      ffmpeg()
        .input(vocalPath)
        .input(instrumentalPath)
        .complexFilter([
          '[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo[vocal]',
          '[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo[inst]',
          '[vocal][inst]amix=inputs=2:duration=longest:dropout_transition=3[audio]'
        ])
        .outputOptions([
          '-map', '[audio]',
          '-c:a', 'libmp3lame',
          '-q:a', '2',
          '-ar', '44100',
          '-ac', '2'
        ])
        .on('start', (commandLine) => {
          console.log('FFmpeg command:', commandLine);
        })
        .on('progress', (progress) => {
          console.log(`Processing: ${progress.percent}% done`);
        })
        .on('end', () => {
          console.log(`Audio combination completed: ${outputPath}`);
          resolve(`/output/${outputFileName}`);
        })
        .on('error', (err) => {
          console.error('Error combining audio:', err.message);
          reject(err);
        })
        .save(outputPath);
    });
  }

  async generateRhythmBase(tempo = 'medium', duration = 30, outputFileName = null) {
    const outputId = outputFileName || `rhythm_${uuidv4()}.mp3`;
    const outputPath = path.join(outputDir, outputId);

    const tempoConfig = {
      slow: { bpm: 80, frequency: 200, spacing: 0.75 },
      medium: { bpm: 110, frequency: 300, spacing: 0.545 },
      fast: { bpm: 140, frequency: 400, spacing: 0.429 }
    };

    const config = tempoConfig[tempo] || tempoConfig.medium;
    const beatCount = Math.floor((duration / 60) * config.bpm);

    return new Promise((resolve, reject) => {
      const filterComplex = [];
      
      for (let i = 0; i < beatCount; i++) {
        const timing = i * config.spacing;
        filterComplex.push(
          `aevalsrc=exprs=sin(2*PI*${config.frequency}*t)*exp(-t*8)*${0.3 + (i % 4 === 0 ? 0.4 : 0)}:s=44100:d=${config.spacing}[beat${i}]`
        );
      }

      const amixInputs = beatCount;
      filterComplex.push(`amix=inputs=${amixInputs}:duration=first:dropout_transition=0[audio]`);

      ffmpeg()
        .input(`aevalsrc=exprs=0:s=44100:d=${duration}[empty]`)
        .complexFilter(filterComplex)
        .outputOptions([
          '-map', '[audio]',
          '-c:a', 'libmp3lame',
          '-q:a', '2',
          '-ar', '44100',
          '-ac', '2'
        ])
        .on('end', () => {
          console.log(`Rhythm base generated: ${outputPath}`);
          resolve(`/output/${outputId}`);
        })
        .on('error', (err) => {
          console.error('Error generating rhythm base:', err.message);
          reject(err);
        })
        .save(outputPath);
    });
  }

  async createYemeniStyleBeat(style = 'traditional', tempo = 'medium', outputFileName = null) {
    const outputId = outputFileName || `yemeni_beat_${uuidv4()}.mp3`;
    const outputPath = path.join(outputDir, outputId);

    const stylePatterns = {
      traditional: {
        instruments: ['drum', 'clap', 'woodblock'],
        pattern: 'strong-weak-medium-weak',
        accent: 0.6
      },
      modern: {
        instruments: ['kick', 'snare', 'hihat'],
        pattern: 'kick-snare-hihat-snare',
        accent: 0.8
      },
      folk: {
        instruments: ['hand-drum', 'finger-cymbal', 'frame-drum'],
        pattern: 'accent-soft-accent-soft',
        accent: 0.5
      }
    };

    const pattern = stylePatterns[style] || stylePatterns.traditional;
    const rhythmConfig = this.getRhythmConfig(tempo);

    return new Promise((resolve, reject) => {
      ffmpeg()
        .input('anullsrc=r=44100:cl=stereo')
        .duration(30)
        .audioFilters([
          `aevalsrc=exprs='sin(2*PI*${rhythmConfig.frequency}*t)*${pattern.accent}*exp(-t*10)':s=44100:d=0.1[beat]`,
          'amerge=inputs=1',
          'aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo'
        ])
        .outputOptions([
          '-c:a', 'libmp3lame',
          '-b:a', '192k'
        ])
        .on('end', () => {
          console.log(`Yemeni style beat generated: ${outputPath}`);
          resolve({
            path: `/output/${outputId}`,
            style,
            tempo,
            pattern: pattern.pattern
          });
        })
        .on('error', (err) => {
          console.error('Error generating Yemeni beat:', err.message);
          reject(err);
        })
        .save(outputPath);
    });
  }

  getRhythmConfig(tempo) {
    const configs = {
      slow: { bpm: 80, frequency: 150 },
      medium: { bpm: 110, frequency: 220 },
      fast: { bpm: 140, frequency: 280 }
    };
    return configs[tempo] || configs.medium;
  }

  async adjustTempo(audioPath, tempoMultiplier) {
    const outputFileName = `tempo_adjusted_${uuidv4()}.mp3`;
    const outputPath = path.join(outputDir, outputFileName);

    return new Promise((resolve, reject) => {
      ffmpeg(audioPath)
        .audioFilters(`atempo=${tempoMultiplier}`)
        .outputOptions([
          '-c:a', 'libmp3lame',
          '-q:a', '2'
        ])
        .on('end', () => {
          console.log(`Tempo adjusted: ${outputPath}`);
          resolve(`/output/${outputFileName}`);
        })
        .on('error', (err) => {
          console.error('Error adjusting tempo:', err.message);
          reject(err);
        })
        .save(outputPath);
    });
  }

  async fadeAudio(audioPath, fadeIn = 2, fadeOut = 3) {
    const outputFileName = `faded_${uuidv4()}.mp3`;
    const outputPath = path.join(outputDir, outputFileName);

    return new Promise((resolve, reject) => {
      ffmpeg(audioPath)
        .audioFilters([
          `afade=t=in:ss=0:d=${fadeIn}`,
          `afade=t=out:st=-${fadeOut}:d=${fadeOut}`
        ])
        .outputOptions([
          '-c:a', 'libmp3lame',
          '-q:a', '2'
        ])
        .on('end', () => {
          console.log(`Audio faded: ${outputPath}`);
          resolve(`/output/${outputFileName}`);
        })
        .on('error', (err) => {
          console.error('Error fading audio:', err.message);
          reject(err);
        })
        .save(outputPath);
    });
  }

  validateAudioFile(filePath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err);
        } else {
          resolve(metadata);
        }
      });
    });
  }

  async getAudioDuration(filePath) {
    try {
      const metadata = await this.validateAudioFile(filePath);
      return metadata.format.duration;
    } catch (error) {
      console.error('Error getting audio duration:', error);
      throw error;
    }
  }
}

module.exports = new AudioProcessor();