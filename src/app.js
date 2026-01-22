const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
require('dotenv').config();

const songGenerator = require('./services/songGenerator');
const audioProcessor = require('./services/audioProcessor');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../public')));

const uploadsDir = path.join(__dirname, '../uploads');
const outputDir = path.join(__dirname, '../output');

fs.ensureDirSync(uploadsDir);
fs.ensureDirSync(outputDir);

app.use('/uploads', express.static(uploadsDir));
app.use('/output', express.static(outputDir));

app.get('/', (req, res) => {
  res.json({
    message: 'Yemeni AI Song Generator API',
    endpoints: {
      generateSong: 'POST /api/generate-song',
      getSong: 'GET /api/songs/:id',
      listSongs: 'GET /api/songs'
    }
  });
});

app.post('/api/generate-song', async (req, res) => {
  try {
    const { lyrics, style = 'traditional', tempo = 'medium', mood = 'neutral' } = req.body;
    
    if (!lyrics) {
      return res.status(400).json({ error: 'Lyrics are required' });
    }

    console.log('Generating Yemeni song with parameters:', { style, tempo, mood });
    
    const songResult = await songGenerator.generateSong({
      lyrics,
      style,
      tempo,
      mood
    });

    res.json({
      success: true,
      song: songResult
    });

  } catch (error) {
    console.error('Song generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate song',
      details: error.message
    });
  }
});

app.get('/api/songs/:id', async (req, res) => {
  try {
    const songId = req.params.id;
    const songPath = path.join(outputDir, `${songId}.json`);
    
    if (!await fs.pathExists(songPath)) {
      return res.status(404).json({ error: 'Song not found' });
    }
    
    const songData = await fs.readJson(songPath);
    res.json(songData);
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/songs', async (req, res) => {
  try {
    const files = await fs.readdir(outputDir);
    const songFiles = files.filter(file => file.endsWith('.json'));
    
    const songs = [];
    for (const file of songFiles) {
      const songData = await fs.readJson(path.join(outputDir, file));
      songs.push(songData);
    }
    
    res.json({ songs });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/combine-audio', async (req, res) => {
  try {
    const { vocalPath, instrumentalPath, songId } = req.body;
    
    if (!vocalPath || !instrumentalPath) {
      return res.status(400).json({ error: 'Both vocal and instrumental paths are required' });
    }

    const result = await audioProcessor.combineAudioTracks(vocalPath, instrumentalPath, songId);
    
    res.json({
      success: true,
      outputPath: result
    });

  } catch (error) {
    console.error('Audio combination error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to combine audio tracks'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Yemeni AI Song Generator running on port ${PORT}`);
  console.log(`Uploads directory: ${uploadsDir}`);
  console.log(`Output directory: ${outputDir}`);
});

module.exports = app;