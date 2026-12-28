import domino from 'domino';

/**
 * @param {number} val
 * @rturn {string}
 */
function fix( num ) {
	return parseFloat( num.toFixed( 1 ), 10 );
}

/**
 * @param {number} val
 * @rturn {string}
 */
function fromFahrenheitToCelcius( val ) {
    return fix( ( val - 32 ) * 5 / 9 );
}

/**
 * @param {number} val
 * @rturn {string}
 */
function fromInchesToMm( val ) {
    return val ? fix( val / 0.0393700787402 ) : undefined;
}

/**
 *
 * @param {Object} data Data returned by https://en.wikipedia.org/w/api.php?action=parse&format=json&page=Butte,_Montana&formatversion=2
 * @return {Object} climate data
 */
const importClimateWikipedia = ( data ) => {
    const domimpl = domino.createDOMImplementation();
    const doc = domimpl.createHTMLDocument();
    doc.body.innerHTML = data.parse.text;
    const climateTable = Array.from( doc.querySelectorAll( 'table.wikitable' ) )
        .find( ( table ) => /Mean daily maximum/.test( table.textContent ) );
    if ( !climateTable ) {
        return false;
    }
    const rows = Array.from( climateTable.querySelectorAll( 'tr' ) );
    const getRow = ( regex ) => rows.find( ( row ) => {
        const th = row.querySelector( 'th' );
        return th && regex.test( th.textContent );
    } );
    // Wikipedia climate tables list both units per cell, e.g. "3.3 (37.9)" or
    // "32.1 (0.1)", but which unit comes first (metric or imperial) varies by
    // locale, so figure out the metric value's position from the row heading
    // (e.g. "°C (°F)" vs "°F (°C)", "mm (inches)" vs "inches (mm)") instead
    // of assuming an order.
    const metricValueIndex = ( row, metricUnit, imperialUnit ) => {
        const heading = row ? row.querySelector( 'th' ).textContent : '';
        const metricPos = heading.indexOf( metricUnit );
        const imperialPos = heading.indexOf( imperialUnit );
        return metricPos !== -1 && ( imperialPos === -1 || metricPos < imperialPos ) ? 0 : 1;
    };
    const extractRow = ( row, metricUnit, imperialUnit ) => {
        if ( !row ) {
            return [];
        }
        const index = metricValueIndex( row, metricUnit, imperialUnit );
        return Array.from( row.querySelectorAll( 'td' ) ).slice( 0, 12 ).map( ( td ) => {
            const text = td.textContent.trim().replace( /[−]/g, '-' );
            const matches = text.match( /-?\d+(?:\.\d+)?/g ) || [];
            const value = matches[ index ] !== undefined ? matches[ index ] : matches[ 0 ];
            return value !== undefined ? fix( parseFloat( value, 10 ) ) : undefined;
        } );
    };

    const highs = extractRow( getRow( /Mean daily maximum/ ), '°C', '°F' );
    const lows = extractRow( getRow( /Mean daily minimum/ ), '°C', '°F' );
    const precipitations = extractRow( getRow( /precipitation|rainfall/i ), 'mm', 'inches' );

    return highs.map( ( high, i ) => ( {
        high,
        low: lows[ i ],
        precipitation: precipitations[ i ]
    } ) );
};


/**
 * 
 * @param {Object} data Data returned https://en.wikivoyage.org/wiki/Special:ApiSandbox#action=parse&format=json&page=Salt_Lake_City&formatversion=2
 *  or https://en.wikivoyage.org/w/api.php?action=parse&format=json&page=Homer&formatversion=2
 * @param {boolean} usesImperial whether to convert
 * @return {Object} climate data
 */
const importClimateWikivoyage = ( data, usesImperial = false ) => {
    const domimpl = domino.createDOMImplementation();
    const doc = domimpl.createHTMLDocument();
    doc.body.innerHTML = data.parse.text;
    const climateTable = Array.from(doc.querySelectorAll('.infobox')).filter((t) => t.querySelectorAll('.climate-red').length)
        .map((table)=>table.querySelector('.infobox'))[ 0 ];
    //console.log(climateTable.outerHTML);
    if ( climateTable ) {
        const isMetricTable = /temperatures in °C/.test( climateTable.textContent );
        const convert = usesImperial && !isMetricTable;
        const tableRow = Array.from(
            climateTable.querySelectorAll('tr')
        ).filter((row) => row && !row.querySelector( 'th' ) && row.querySelectorAll('td div [style]').length );
        return Array.from( tableRow[0].querySelectorAll( 'td' ) )
            .filter((col) => !!col.querySelector( 'div[style]' ))
            .map( ( col ) => {
                let precipitation;
                let high;
                let low;
                Array.from( col.querySelectorAll( 'div > div' ) ).forEach( ( d ) => {
                    const text = d.textContent.trim().replace( /[−]/, '-' );
                    if ( !text ) {
                        return;
                    }
                    const value = parseFloat( text, 10 );
                    const style = d.getAttribute( 'style' ) || '';
                    if ( ( d.getAttribute( 'class' ) || '' ).includes( 'climate-red' ) ) {
                        if ( high === undefined ) {
                            high = value;
                        } else {
                            low = value;
                        }
                    } else if ( style.includes( 'climate-table-precipitation' ) ) {
                        precipitation = value;
                    }
                } );
                return {
                    precipitation: convert ? fromInchesToMm( precipitation ) : precipitation,
                    low: convert ? fromFahrenheitToCelcius( low ) : low,
                    high: convert ? fromFahrenheitToCelcius( high ) : high
                };
            });
    }
    return false;
};


function calculateRegionClimate( cities ) {
    const climates = cities.map( c => c.climate ).filter( ( c ) => c && c.length === 12 );
    if ( !climates.length ) {
        return false;
    } else {
        let newC = [];
        climates.forEach( ( climate, i ) => {
            if ( !newC[i] ) {
                newC = climate;
            } else {
                // run through all the climates.
                newC.forEach( ( month, i ) => {
                    const newMonth = climate[i];
                    if ( !month.heading ) {
                        month.heading = newMonth.heading;
                    }
                    if ( !month.high || month.high < newMonth.high ) {
                        month.high = newMonth.high;
                    }
                    if ( !month.low || month.low > newMonth.low ) {
                        month.low = newMonth.low;
                    }
                    if ( !month.precipitation || month.precipitation < newMonth.precipitation ) {
                        month.precipitation = newMonth.precipitation;
                    }
                    newC[i] = month;
                } );
                
            }
        } );
        return newC;
    }
}

export {
    importClimateWikipedia,
    importClimateWikivoyage,
    calculateRegionClimate
};
