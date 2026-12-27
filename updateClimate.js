
import fs from 'fs';
import path from 'path';
import { importClimateWikivoyage } from './build-src/climate.js'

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
 * @param {string} [country] name to restrict the search to, e.g. "United States of America"
 * @return {string[]} paths to the JSON files to scan
 */
function findJsonFilesToScan( country ) {
    if ( !country ) {
        return findJsonFiles( PUBLIC_DIR );
    }
    const files = [];
    const countryFile = path.join( COUNTRY_DIR, `${country}.json` );
    if ( fs.existsSync( countryFile ) ) {
        files.push( countryFile );
    }
    const countryRegionDir = path.join( COUNTRY_DIR, country );
    if ( fs.existsSync( countryRegionDir ) ) {
        files.push( ...findJsonFiles( countryRegionDir ) );
    }
    return files;
}

/**
 * Scans the JSON files in the public folder for a "places" key and
 * reports the places that are missing climate data.
 *
 * @param {string} [country] name to restrict the search to, e.g. "United States of America"
 * @return {Array<{file: string, place: string}>}
 */
function findPlacesMissingClimate( country ) {
    const missing = [];
    findJsonFilesToScan( country ).forEach( ( file ) => {
        const data = JSON.parse( fs.readFileSync( file ).toString() );
        if ( !data.places ) {
            return;
        }
        Object.keys( data.places ).forEach( ( place ) => {
            if ( !data.places[ place ].climate ) {
                missing.push( { file, place } );
            }
        } );
    } );
    return missing;
}

async function importClimate( place ) {
    const r = await fetch( `https://en.wikivoyage.org/w/api.php?action=parse&format=json&page=${encodeURIComponent(place)}&formatversion=2`)
    const data = await r.json();
    const climate = importClimateWikivoyage(data);
    return climate;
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

/**
 * Fetches and saves climate data for each place missing it in a given file.
 *
 * @param {string} file to update
 * @param {string[]} places missing climate data in that file
 */
async function addClimateToFile( file, places ) {
    const data = JSON.parse( fs.readFileSync( file ).toString() );
    for ( const place of places ) {
        console.log( `- ${place} (${file})` );
        const climate = await importClimate( place );
        if ( climate ) {
            data.places[ place ].climate = climate;
        } else {
            console.warn( `  no climate data found for ${place}` );
        }
    }
    fs.writeFileSync( file, JSON.stringify( data, null, "\t" ) );
}

const country = process.argv[2];
const missing = findPlacesMissingClimate( country );
console.log( `Found ${missing.length} places missing climate data${country ? ` in ${country}` : ''}:` );

const missingByFile = groupMissingByFile( missing );
for ( const [ file, places ] of missingByFile ) {
    await addClimateToFile( file, places );
}
