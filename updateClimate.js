
import fs from 'fs';
import path from 'path';
import domino from 'domino';
import { importClimateWikivoyage, importClimateWikipedia } from './build-src/climate.js'

const PUBLIC_DIR = 'public';
const COUNTRY_DIR = 'public/data/country';

/**
 * @param {string} dir to search
 * @return {string[]} paths to all .json files found recursively under dir
 */
function findJsonFiles( dir ) {
    let results = [];
    for ( const entry of fs.readdirSync( dir, { withFileTypes: true } ) ) {
        const fullPath = path.join( dir, entry.name );
        if ( entry.isDirectory() ) {
            results = results.concat( findJsonFiles( fullPath ) );
        } else if ( entry.name.endsWith( '.json' ) ) {
            results.push( fullPath );
        }
    }
    return results;
}

/**
 * Looks for a country JSON file or a nested region JSON file (e.g. a US state)
 * matching the given name.
 *
 * @param {string} name of a country or region, e.g. "United States of America" or "Delaware"
 * @return {string[]} paths to the matching JSON files, empty if none found
 */
function findCountryOrRegionFiles( name ) {
    const files = [];
    const countryFile = path.join( COUNTRY_DIR, `${name}.json` );
    if ( fs.existsSync( countryFile ) ) {
        files.push( countryFile );
    }
    const countryRegionDir = path.join( COUNTRY_DIR, name );
    if ( fs.existsSync( countryRegionDir ) ) {
        files.push( ...findJsonFiles( countryRegionDir ) );
    }
    if ( !files.length ) {
        findJsonFiles( COUNTRY_DIR ).forEach( ( file ) => {
            if ( path.basename( file ) === `${name}.json` ) {
                files.push( file );
            }
        } );
    }
    return files;
}

/**
 * @param {Object} place
 * @return {boolean}
 */
function isMissingClimate( place ) {
    return place.climate === undefined;
}

/**
 * @param {Object} place
 * @return {boolean}
 */
function isMissingLatLon( place ) {
    return typeof place.lat !== 'number' || typeof place.lon !== 'number';
}

/**
 * Scans the JSON files in the public folder for a "places" key and
 * reports the places that are missing climate and/or lat/lon data.
 *
 * @param {string} [query] a country, region, or specific place name to restrict the
 *  search to, e.g. "United States of America", "Delaware", or "Wilmington"
 * @return {Array<{file: string, place: string}>}
 */
function findPlacesMissingData( query ) {
    const missing = [];
    const scopedFiles = query ? findCountryOrRegionFiles( query ) : [];
    // if query didn't match a country or region, treat it as a specific place name.
    const placeFilter = query && !scopedFiles.length ? query : null;
    const files = scopedFiles.length ? scopedFiles : findJsonFiles( PUBLIC_DIR );
    files.forEach( ( file ) => {
        const data = JSON.parse( fs.readFileSync( file ).toString() );
        if ( !data.places ) {
            return;
        }
        Object.keys( data.places ).forEach( ( place ) => {
            if ( placeFilter && place !== placeFilter ) {
                return;
            }
            const placeData = data.places[ place ];
            if ( isMissingClimate( placeData ) || isMissingLatLon( placeData ) ) {
                missing.push( { file, place } );
            }
        } );
    } );
    return missing;
}

/**
 * Extracts a page's own coordinates from the HTML `action=parse` already returns,
 * so no extra request (e.g. prop=coordinates) is needed. Wikipedia infoboxes render
 * this as a plain "lat; lon" geo microformat span, while Wikivoyage quickbars render
 * it with nested latitude/longitude abbr tags; both use the first ".geo" element.
 *
 * @param {string} html as returned by data.parse.text
 * @return {{lat: number, lon: number}|null}
 */
function extractLatLon( html ) {
    const domimpl = domino.createDOMImplementation();
    const doc = domimpl.createHTMLDocument();
    doc.body.innerHTML = html;
    const geo = doc.querySelector( '.geo' );
    if ( !geo ) {
        return null;
    }
    const latAbbr = geo.querySelector( '.latitude' );
    const lonAbbr = geo.querySelector( '.longitude' );
    const [ lat, lon ] = latAbbr && lonAbbr ?
        [ latAbbr.textContent, lonAbbr.textContent ] :
        geo.textContent.split( ';' );
    const parsedLat = parseFloat( lat );
    const parsedLon = parseFloat( lon );
    return Number.isFinite( parsedLat ) && Number.isFinite( parsedLon ) ?
        { lat: parsedLat, lon: parsedLon } :
        null;
}

async function fetchWikipedia( place ) {
    const r = await fetch( `https://en.wikipedia.org/w/api.php?action=parse&format=json&prop=text&page=${encodeURIComponent(place)}&formatversion=2`)
    return r.json();
}

async function fetchWikivoyage( place ) {
    const r = await fetch( `https://en.wikivoyage.org/w/api.php?action=parse&format=json&prop=text&page=${encodeURIComponent(place)}&formatversion=2`)
    return r.json();
}

/**
 * Groups missing places by the file they live in, so each file is
 * read and written back exactly once.
 *
 * @param {Array<{file: string, place: string}>} missing
 * @return {Map<string, string[]>}
 */
function groupMissingByFile( missing ) {
    const byFile = new Map();
    missing.forEach( ( { file, place } ) => {
        if ( !byFile.has( file ) ) {
            byFile.set( file, [] );
        }
        byFile.get( file ).push( place );
    } );
    return byFile;
}

const MAX_QUERIES = 4;
let queries = 0;

/**
 * Fetches and saves climate and/or lat/lon data for each place missing it in a given file.
 *
 * @param {string} file to update
 * @param {string[]} places missing data in that file
 */
async function addDataToFile( file, places ) {
    const imperial = file.includes( 'United States of America' );
    const data = JSON.parse( fs.readFileSync( file ).toString() );
    for ( const place of places ) {
        console.log( `- ${place} (${file})` );
        if ( queries >= MAX_QUERIES ) {
            console.warn( `Skipping (too many requests)` );
            continue;
        }
        queries++;
        const placeData = data.places[ place ];
        const needsClimate = isMissingClimate( placeData );
        const needsLatLon = isMissingLatLon( placeData );

        const wikivoyageData = await fetchWikivoyage( place );
        const hasWikivoyageText = !!( wikivoyageData && wikivoyageData.parse && wikivoyageData.parse.text );
        let climate = hasWikivoyageText ? importClimateWikivoyage( wikivoyageData, imperial ) : false;
        let latLon = hasWikivoyageText ? extractLatLon( wikivoyageData.parse.text ) : null;

        if ( ( needsClimate && !climate ) || ( needsLatLon && !latLon ) ) {
            console.warn( `  missing data for ${place} in wikivoyage, trying Wikipedia` );
            const wikipediaTitle = placeData.wikipedia || place;
            const wikipediaData = await fetchWikipedia( wikipediaTitle );
            if ( wikipediaData && wikipediaData.parse && wikipediaData.parse.text ) {
                climate = climate || importClimateWikipedia( wikipediaData );
                latLon = latLon || extractLatLon( wikipediaData.parse.text );
            }
        }

        if ( needsClimate ) {
            if ( climate ) {
                placeData.climate = climate;
            } else {
                console.warn( `  no climate data found for ${place}` );
            }
        }
        if ( needsLatLon ) {
            if ( latLon ) {
                placeData.lat = latLon.lat;
                placeData.lon = latLon.lon;
            } else {
                console.warn( `  no lat/lon found for ${place}` );
            }
        }
    }
    fs.writeFileSync( file, JSON.stringify( data, null, "\t" ) );
}

const query = process.argv[2];
const missing = findPlacesMissingData( query );
console.log( `Found ${missing.length} places missing climate or lat/lon data${query ? ` in ${query}` : ''}:` );

if ( query ) {
    const missingByFile = groupMissingByFile( missing );
    for ( const [ file, places ] of missingByFile ) {
        await addDataToFile( file, places );
    }
} else {
    missing.forEach((m) => {
        console.log(m.place, m.file);
    })
}