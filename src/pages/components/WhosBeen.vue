<script setup>
import { computed } from 'vue'
import Note from './Note.vue';
import Face from './Face.vue';
const props = defineProps({
    seenL: Number,
    seen: Number,
    useBoolean: Boolean
});
const getOpacity = ( seen ) => seen ? '' : 'opacity: 0.5';
const getStatus = ( seen ) => seen === 1 ? 'yes' : 'no';
const getCount = ( seen ) => `#${seen || '??'}`;
const getCaption = ( s, useBoolean ) => useBoolean ? getStatus( s ) : getCount( s );
const msgLinz = computed( () => getCaption( props.seenL, props.useBoolean ) );
const msgJon = computed( () => getCaption( props.seen, props.useBoolean ) );
</script>

<template>  
    <note>
        <h2>Who's been?</h2>
        <div class="face-lineup">
            <face :style="getOpacity(seenL)" name="linz">{{ msgLinz }}</face>
            <face :style="getOpacity(seen) "name="jon">{{ msgJon }}</face>
        </div>
    </note>
</template>

<style scoped>
.face-lineup {
    display: flex;
    column-gap: 8px;
    flex-flow: row;
    flex-wrap: wrap;
}
</style>
