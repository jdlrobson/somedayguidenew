<script setup>
import { ref } from 'vue'
import Header from './components/Header.vue';
import Postit from './components/Postit.vue';
import InspirationBoard from './components/InspirationBoard.vue';
import SeenBadge from './components/SeenBadge.vue';
import countryData from '../../public/data/countries.json';
import Filterer from './components/Filterer.vue';

const ALL_COUNTRIES = Object.keys( countryData ).map( ( title ) => {
    return Object.assign( {
        href: `/country/${ title }`
    }, countryData[ title ] );
});

const countries = ref(
    ALL_COUNTRIES
);

const filterChange = ( newCountries ) => {
    countries.value = newCountries;
};

const currentMonth = new Date().getMonth();

const getTemperature = ( c ) => {
    const climate = c.climate && c.climate[currentMonth];
    if ( !climate || climate.low === null || climate.high === null ) {
        return null;
    }
    return climate;
};

</script>
<template>
    <div class="page-home">
        <Header :hero="`your scrapbook for exploring the world`" :zoom="0.1">
        </Header>
        <article>
            <Filterer @filterChange="filterChange"
                :countries="ALL_COUNTRIES"
            >
                <p>Two drifters off to see the world. There's such a lot of world to see. Someday guide provides a jumping off point for finding the highlights, hopefully some day you'll see some of those.</p>
            </Filterer>
            <InspirationBoard>
                <Postit v-for="(c, i) in countries"
                    :title="c.title" :thumbnail="c.thumbnail"
                    :href="c.href"
                    :thumbnailSource="c.thumbnailSource"
                    :style="i % 2 === 0 ? `transform: rotate(3deg)` : `transform: rotate(-3deg)`">
                    <SeenBadge :seen="c.seen" :seenL="c.seenL" :snippets="c.snippets"
                        :temperature="getTemperature(c)"
                        :show-count="c.UN !== false" position="bottom"></SeenBadge>
                </Postit>
            </InspirationBoard>
        </article>
    </div>
</template>

<style scoped>
section.note {
    margin-top: 10px;
}
p {
    margin-bottom: 0;
}
label {
    margin-right: 8px;
    font-style: italic;
}
select ~ label {
    margin-left: 8px;
}
@media ( max-width: 700px ) {
    .page-home .postit {
        width: 49vw;
        height: 200px;
    }
}
</style>
