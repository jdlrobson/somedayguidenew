<script setup>
import { ref, defineProps } from 'vue';
import { useRoute } from 'vue-router';
import Header from './components/Header.vue';
import Postit from './components/Postit.vue';
import Filterer from './components/Filterer.vue';
import InspirationBoard from './components/InspirationBoard.vue';
import SeenBadge from './components/SeenBadge.vue';
import regions from '../../public/data/regions.json';
const route = useRoute();
const regionName = route.params.region;
const regionInfo = regions[regionName] || {};

import { getCountriesInRegion } from '../utils';

const ALL_COUNTRIES_IN_REGION = getCountriesInRegion( regionName );

const countries = ref(
    ALL_COUNTRIES_IN_REGION
);

const desc = ref(
    regionInfo.description || 'No note about this region of the world'
);

const percentage = Math.floor(
    100 * (
        countries.value
            .filter((c)=>c.seenL !== undefined || c.seen !== undefined ).length /
        countries.value.length
    )
);

const filterChange = ( newCountries ) => {
    countries.value = newCountries;
};

</script>
<template>
    <div class="page-home">
        <Header
            :title="regionName"
            :hero="`your scrapbook for exploring the world`" :region="regionName" :zoom="regionInfo.zoom">
        </Header>
        <article>
            <Filterer @filterChange="filterChange"
                :countries="ALL_COUNTRIES_IN_REGION"
            >
                <p>Jon and Linzy have visited {{ percentage }}% of this region.</p>
                <p>{{ desc }}</p>
            </Filterer>
            <InspirationBoard>
                <Postit v-for="(c, i) in countries"
                    :title="c.title" :thumbnail="c.thumbnail"
                    :href="c.href"
                    :thumbnailSource="c.thumbnailSource"
                    :style="i % 2 === 0 ? `transform: rotate(3deg)` : `transform: rotate(-3deg)`">
                    <SeenBadge :seen="c.seen" :seenL="c.seenL" :snippets="c.snippets"
                        :show-count="true" position="bottom"></SeenBadge>
                </Postit>
            </InspirationBoard>
        </article>
    </div>
</template>

<style scoped>
.search {
    height: 40px;
    margin: 10px 0;
    width: 100%;
}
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
