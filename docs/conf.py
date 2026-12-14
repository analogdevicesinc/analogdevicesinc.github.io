from os import path
import sys
sys.path.insert(0, path.abspath('ext'))

# -- Project information -----------------------------------------------------

repository = 'analogdevicesinc.github.io'
project = 'Open source landing page'
copyright = '2026, Analog Devices, Inc.'
author = 'Analog Devices, Inc.'

language = 'en'

# -- General configuration ---------------------------------------------------

extensions = [
    'adi_doctools',
    'ext_landing_page',
]

needs_extensions = {
    'adi_doctools': '0.5'
}

exclude_patterns = ['_build', '_data', 'Thumbs.db', '.DS_Store']
source_suffix = '.rst'

# -- Custom extensions configuration ------------------------------------------

landing_repo = True

# -- External docs configuration ----------------------------------------------

interref_repos = [
    'libiio/v1.0.0',
    'system-level',
]

# -- Options for HTML output --------------------------------------------------

html_theme = 'harmonic'

html_theme_options = {
    "landing_page": True,
}

html_static_path = ["sources"]
html_extra_path = ["sources/robots.txt", "pwa"]
html_favicon = path.join("sources", "icon.svg")
