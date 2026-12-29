<script setup>
import { ref, onMounted, onUpdated } from 'vue'
import { useRoute } from 'vue-router';
const route = useRoute();
const countryName = route.params.country;
import Header from './components/Header.vue';
import Note from './components/Note.vue';
import countryData from '../../public/data/countries.json';
import regionsData from '../../public/data/regions.json';
import WhosBeen from './components/WhosBeen.vue';
import StoryBoard from './components/StoryBoard.vue';
import ImageCircle from './components/ImageCircle.vue';
import Postit from './components/Postit.vue';
import InspirationBoard from './components/InspirationBoard.vue';
import Climate from './components/Climate.vue';
import SnipLink from './components/SnipLink.vue';
import Map from './components/Map.vue';
import EmbedInstagram from './components/EmbedInstagram.vue';
import EmbedYoutube from './components/EmbedYoutube.vue';
import NoteToSelf from './components/NoteToSelf.vue';
import EditLink from './components/EditLink.vue';

const countries = ref( countryData );
const country = ref(
    countryData[countryName]
);
const center = ref( [
    country.value.lat,
    country.value.lon
] );
const zoom = ref( country.value.zoom );
const editUrl = `https://github.com/jdlrobson/somedayguidenew/edit/main/notes/country/${countryName}/note.txt`;
const addSnippetUrl = `https://github.com/jdlrobson/somedayguidenew/new/main/notes/country/${countryName}/snippets`;
const editDestinationsUrl = `https://github.com/jdlrobson/somedayguidenew/edit/main/notes/country/${countryName}/destinations.txt`
const places = ref( {} );
const snippets = ref( [] );
const note = ref( '' );
const regions = ref( [] );
const destinationCoordinates = ref( [] );
const loadInstagram = () => {
    if (window.instgrm) window.instgrm.Embeds.process();
}
onUpdated(() => {
    loadInstagram();
} );
const mapReady = ref( false );

let hero = ref( '' );
const makeHero = ( isLoaded ) => {
    const count = isLoaded ? country.value.snippets : '■';
    hero.value = `${ count } hand curated things to see in ${countryName}`;
};
makeHero();

onMounted(() => {
    fetch(`/data/country/${countryName}.json`).then((r) => r.json())
        .then(( country ) => {
            regions.value = country.regions || [];
            note.value = country.note;
            places.value = country.places;
            const placeKeys = Object.keys(country.places);
            destinationCoordinates.value = placeKeys.filter((p)=>places.value[p].lat).map((title) => {
                const p = places.value[title];
                return {
                    title,
                    coordinates: [ p.lat, p.lon ],
                    path: '#'
                };
            }).concat(
                ( country.regions || [] ).filter( ( region ) => region.lat && region.lon )
                    .map(
                        ( region ) => ( {
                            title: region.name,
                            coordinates: [ region.lat, region.lon ],
                            path: `/country/${countryName}/${region.name}`
                        } )
                    )
            );
            mapReady.value = true;
            snippets.value = country.snippets;
            makeHero( true );
            loadInstagram();
        })
})

const wikivoyageTitle = country.value.wikivoyageTitle || country.value.title;
const getThumbnail = ( n ) => {
    if ( countries[n] ) {
        return ountries[n].thumbnail;
    } else if ( regionsData[n] ) {
        return regionsData[n].thumbnail;
    } else {
        return '';
    }
}
</script>
<template>
    <div class="page-country">
        <Header :title="countryName" :center="center" :zoom="zoom"
            :hero="hero"></Header>
        <article>
            <note :is-wide="true">
                <p>From <a :href="`https://en.wikipedia.org/wiki/${countryName}`">Wikipedia</a>: {{ country.description }}</p>
                <RouterLink to="/#search">find another country</RouterLink>
            </note>
            <StoryBoard>
                <WhosBeen :seen="country.seen" :seenL="country.seenL"
                    :use-boolean="country.UN === false"></WhosBeen>
                <note>
                    <Map v-if="mapReady"
                        :places="destinationCoordinates"
                        :center="[ country.lat, country.lon ]" :zoom="country.zoom || 8"></Map>
                    <EditLink :href="editDestinationsUrl"></EditLink>
                </note>
                <note>
                    <h2>Nearby</h2>
                    <div class="country-lineup">
                        <ImageCircle v-for="n in country.neighbors"
                            :href="countries[n] ? `/country/${n}` : `/region/${n}`"
                            size="small"
                            :src="getThumbnail(n)">
                            {{ n }}
                        </ImageCircle>
                    </div>
                    <p v-if="country.airports.length">
                        International Airports:
                        <span v-for="a in country.airports">
                            <a target="_blank"
                            :href="`https://www.flightaware.com/live/airport/${ a }`">{{ a }}</a>&nbsp;
                        </span>
                    </p>
                </note>
                <NoteToSelf :is-wide="true" :note="note" :href="editUrl" :wikivoyage="true" :title="wikivoyageTitle"></NoteToSelf>
            </StoryBoard>
            <InspirationBoard>
                 <Postit v-for="(s, i) in snippets" @click="loadInstagram"
                    :big="true"
                    :title="s.title"
                    :text="s.text"
                    :embed="s.embed"
                    :href="s.url"
                    :thumbnailSource="s.source"
                    :editUrl="`https://github.com/jdlrobson/somedayguidenew/edit/main/notes/country/${countryName}/snippets/${s.id}.txt`"
                    :thumbnail="s.src">
                    <div class="embed">
                        <EmbedYoutube
                            v-if="s.src && s.src.indexOf('youtube') > -1"
                            :src="s.src"></EmbedYoutube>
                        <EmbedInstagram
                            v-else-if="s.src && s.src.indexOf('instagram.com') > -1"
                            :src="s.src" :href="s.href"></EmbedInstagram>
                    </div>
                </Postit>
            </InspirationBoard>
            <SnipLink :href="addSnippetUrl"></SnipLink>
            <InspirationBoard>
                <Postit v-for="(d, i) in Object.keys(places).filter((p) => places[p].climate !== false)"
                    :title="d"
                    :embed="true">
                    <span class="no" v-if="places[d].seen">✔️</span>
                    <span class="no noL" v-if="places[d].seenL">✔️</span>
                    <climate v-if="places[d] && places[d].climate" :climate="places[d].climate">
                    </climate>
                    <div v-else>No climate information available.</div>
                </Postit>
                <Postit v-for="region in regions"
                    :title="`${ region.name } (${region.snippets})`"
                    :href="`/country/${countryName}/${region.name}`"
                    :link-title="true"
                    :thumbnail="region.thumbnail"
                    :embed="true"
                >
                    <span class="no" v-if="region.seen">✔️</span>
                    <span class="no noL" v-if="region.seenL">✔️</span>
                    <climate v-if="region.climate" :climate="region.climate">
                    </climate>
                </Postit>
            </InspirationBoard>
        </article>
    </div>
</template>

<style scoped>
.embed {
    display: flex;
    align-items: center;
}
.country-lineup {
    justify-content: space-between;
    display: flex;
    column-gap: 8px;
    flex-flow: row;
    flex-wrap: wrap;
    justify-content: space-between;
}
.postit .no {
  position: absolute;
  right: 0;
  z-index: 10;
  background: yellow;
  color: black;
  width: 38px;
  height: 20px;
  top: 29px;
  padding: 4px;
  opacity: 0.8;
  font-size: 0.75rem;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
}
.postit .noL {
  top: 8px;
  background: #afaff3;
}
</style>
