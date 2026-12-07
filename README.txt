SKY-BOARD ONLINE (free, works on phone & any device)

Folder layout (keep exactly):
  public/index.html   <- your Sky-Board page
  api/flights.js      <- replaces sky-server.py (flights)
  api/img.js          <- replaces sky-server.py (images)
  vercel.json

Deploy (about 5 minutes, free):
1. Make a free account at github.com and create a new repository. Upload all these files/folders to it
   (Add file > Upload files; drag the whole contents of this folder).
2. Go to vercel.com, sign up with GitHub, click "Add New > Project", pick that repository, click Deploy.
3. Vercel gives you a link like https://sky-board-xyz.vercel.app . Open it on your phone. Done.
   In Settings > Data source, "Local helper" now means this website's own server.
