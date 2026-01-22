const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs-extra');
require('dotenv').config();

const outputDir = path.join(__dirname, '../../output');

class SongGenerator {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    this.useOpenAI = !!this.openaiApiKey;
    
    if (this.useOpenAI) {
      const { OpenAI } = require('openai');
      this.openai = new OpenAI({ apiKey: this.openaiApiKey });
    }
  }

  async generateSong({ lyrics, style = 'traditional', tempo = 'medium', mood = 'neutral' }) {
    const songId = uuidv4();
    const timestamp = new Date().toISOString();

    try {
      if (this.useOpenAI) {
        return await this.generateWithOpenAI({ lyrics, style, tempo, mood, songId, timestamp });
      } else {
        return await this.generateMockSong({ lyrics, style, tempo, mood, songId, timestamp });
      }
    } catch (error) {
      console.error('Song generation failed, falling back to mock:', error);
      return await this.generateMockSong({ lyrics, style, tempo, mood, songId, timestamp });
    }
  }

  async generateWithOpenAI({ lyrics, style, tempo, mood, songId, timestamp }) {
    console.log('Using OpenAI for song generation...');

    const prompt = this.buildPrompt({ lyrics, style, tempo, mood });
    
    const response = await this.openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are an expert in Yemeni music and poetry. Generate song structures that respect traditional Yemeni musical forms and rhythms." },
        { role: "user", content: prompt }
      ],
      max_tokens: 1000,
      temperature: 0.7
    });

    const aiResponse = response.choices[0].message.content;
    const songStructure = this.parseAIResponse(aiResponse, lyrics);

    const songData = {
      id: songId,
      timestamp,
      originalLyrics: lyrics,
      style,
      tempo,
      mood,
      processedLyrics: songStructure.processedLyrics,
      musicalStructure: songStructure.musicalStructure,
      rhythmPattern: this.generateRhythmPattern(tempo),
      metadata: {
        duration: songStructure.duration,
        sections: songStructure.sections,
        generatedWith: 'openai'
      }
    };

    await this.saveSongData(songId, songData);
    return songData;
  }

  async generateMockSong({ lyrics, style, tempo, mood, songId, timestamp }) {
    console.log('Using mock generation (no OpenAI key)');

    const mockStructures = {
      traditional: {
        pattern: ["intro", "verse", "chorus", "verse", "bridge", "chorus", "outro"],
        duration: "3:45",
        tempo: this.getTempoValue(tempo)
      },
      modern: {
        pattern: ["intro", "verse", "pre-chorus", "chorus", "verse", "chorus", "bridge", "chorus", "outro"],
        duration: "4:20",
        tempo: this.getTempoValue(tempo) * 1.1
      },
      folk: {
        pattern: ["intro", "verse", "verse", "instrumental", "verse", "outro"],
        duration: "3:20",
        tempo: this.getTempoValue(tempo) * 0.9
      }
    };

    const structure = mockStructures[style] || mockStructures.traditional;
    
    const processedLyrics = this.processLyricsForStructure(lyrics, structure.pattern);
    const rhythmPattern = this.generateRhythmPattern(tempo);

    const songData = {
      id: songId,
      timestamp,
      originalLyrics: lyrics,
      style,
      tempo,
      mood,
      processedLyrics,
      musicalStructure: {
        sections: structure.pattern,
        tempo: structure.tempo,
        duration: structure.duration,
        timeSignature: "4/4",
        key: this.generateKey(mood)
      },
      rhythmPattern,
      metadata: {
        duration: structure.duration,
        sections: structure.pattern.length,
        generatedWith: 'mock'
      }
    };

    await this.saveSongData(songId, songData);
    return songData;
  }

  buildPrompt({ lyrics, style, tempo, mood }) {
    const styleDescriptions = {
      traditional: "traditional Yemeni style with authentic rhythms and structures",
      modern: "contemporary Yemeni pop style with modern arrangements",
      folk: "folk Yemeni style with acoustic and traditional instruments"
    };

    return `
Create a Yemeni song structure for the following lyrics:

Lyrics: "${lyrics}"

Style: ${styleDescriptions[style] || styleDescriptions.traditional}
Tempo: ${tempo}
Mood: ${mood}

Please provide:
1. Processed lyrics structured by musical sections (intro, verse, chorus, etc.)
2. Musical structure with timing and rhythm information
3. Recommended rhythm pattern suitable for Yemeni music
4. Suggested BPM and duration
5. Time signature and musical key

Format the response as a structured song plan that can be parsed.
`;
  }

  parseAIResponse(response, originalLyrics) {
    const lines = response.split('\n');
    const sections = [];
    let currentSection = null;
    let processedLyrics = {};

    lines.forEach(line => {
      const sectionMatch = line.match(/^(intro|verse|chorus|bridge|outro|pre-chorus):?\s*(.+)?$/i);
      if (sectionMatch) {
        currentSection = sectionMatch[1].toLowerCase();
        sections.push(currentSection);
        if (sectionMatch[2]) {
          processedLyrics[currentSection] = sectionMatch[2].trim();
        }
      } else if (currentSection && line.trim()) {
        processedLyrics[currentSection] = (processedLyrics[currentSection] || '') + ' ' + line.trim();
      }
    });

    return {
      processedLyrics: Object.keys(processedLyrics).length > 0 ? processedLyrics : { verse: originalLyrics },
      musicalStructure: {
        sections: sections.length > 0 ? sections : ['verse'],
        tempo: 120,
        duration: '3:30',
        timeSignature: '4/4',
        key: 'C major'
      },
      duration: '3:30',
      sections: sections.length || 1
    };
  }

  processLyricsForStructure(lyrics, sections) {
    const words = lyrics.split(/\s+/);
    const wordsPerSection = Math.ceil(words.length / sections.length);
    const processed = {};

    sections.forEach((section, index) => {
      const start = index * wordsPerSection;
      const end = start + wordsPerSection;
      const sectionWords = words.slice(start, end);
      
      if (sectionWords.length > 0) {
        processed[section] = sectionWords.join(' ');
      }
    });

    return processed;
  }

  generateRhythmPattern(tempo) {
    const patterns = {
      slow: {
        pattern: "O---O---O---O---",
        bpm: 80,
        description: "Slow, contemplative rhythm suitable for traditional Yemeni ballads"
      },
      medium: {
        pattern: "O--O--O--O--",
        bpm: 110,
        description: "Moderate tempo, common in traditional Yemeni songs"
      },
      fast: {
        pattern: "O-O-O-O-O-O-O-O-",
        bpm: 140,
        description: "Fast, energetic rhythm for celebratory songs"
      }
    };

    return patterns[tempo] || patterns.medium;
  }

  getTempoValue(tempo) {
    const tempoMap = {
      slow: 80,
      medium: 110,
      fast: 140
    };
    return tempoMap[tempo] || 110;
  }

  generateKey(mood) {
    const keys = {
      happy: ['C major', 'G major', 'D major'],
      sad: ['A minor', 'E minor', 'D minor'],
      neutral: ['F major', 'Bb major', 'Eb major'],
      energetic: ['A major', 'E major', 'B major']
    };

    const availableKeys = keys[mood] || keys.neutral;
    return availableKeys[Math.floor(Math.random() * availableKeys.length)];
  }

  async saveSongData(songId, songData) {
    try {
      const filePath = path.join(outputDir, `${songId}.json`);
      await fs.writeJson(filePath, songData, { spaces: 2 });
      console.log(`Song data saved: ${filePath}`);
    } catch (error) {
      console.error('Error saving song data:', error);
    }
  }
}

module.exports = new SongGenerator();