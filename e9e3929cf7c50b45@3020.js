// https://observablehq.com/@d3/bar-chart-race-explained@3020
export default function define(runtime, observer) {
  const main = runtime.module();
  const fileAttachments = new Map([["category-brands.csv",new URL("./files/aec3792837253d4c6168f9bbecdf495140a5f9bb1cdb12c7c8113cec26332634a71ad29b446a1e8236e0a45732ea5d0b4e86d9d1568ff5791412f093ec06f4f1",import.meta.url)]]);
  main.builtin("FileAttachment", runtime.fileAttachments(name => fileAttachments.get(name)));
  main.variable(observer()).define(["md"], function(md){return(
md`# Bar Chart Race, Explained PEPE

This is a pedagogical implementation of an animated [bar chart race](/@d3/bar-chart-race). Read on to learn how it works, or fork this notebook and drop in your data!`
)});
  main.variable(observer("data")).define("data", ["d3","FileAttachment"], async function(d3,FileAttachment){return(
d3.csvParse(await FileAttachment("category-brands.csv").text(), d3.autoType)
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The data for the race is a CSV with columns *date* (in [YYYY-MM-DD format](https://www.ecma-international.org/ecma-262/9.0/index.html#sec-date-time-string-format)), *name*, *value* and optionally *category* (which if present determines color). To replace the data, click the file icon <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke-width="2"><path d="M12.1637 11.8446L12.7364 11.286L12.1637 11.8446ZM5.97903 6.6495L11.591 12.4032L12.7364 11.286L7.12442 5.53232L5.97903 6.6495ZM10.6159 13.3544L4.37343 6.95428L3.22804 8.07146L9.47048 14.4715L10.6159 13.3544ZM7.44625 4.02933L13.4139 10.4536L14.5861 9.36462L8.61851 2.94039L7.44625 4.02933ZM4.23394 4.1499C5.0428 3.13633 6.5637 3.07925 7.44625 4.02933L8.61851 2.94039C7.0703 1.27372 4.40228 1.37385 2.98335 3.15189L4.23394 4.1499ZM4.37343 6.95428C3.62641 6.1884 3.56661 4.98612 4.23394 4.1499L2.98335 3.15189C1.81269 4.61883 1.91759 6.72792 3.22804 8.07146L4.37343 6.95428ZM11.591 13.3544C11.3237 13.6284 10.8832 13.6284 10.6159 13.3544L9.47048 14.4715C10.3657 15.3893 11.8412 15.3893 12.7364 14.4715L11.591 13.3544ZM11.591 12.4032C11.8491 12.6678 11.8491 13.0898 11.591 13.3544L12.7364 14.4715C13.6006 13.5855 13.6006 12.172 12.7364 11.286L11.591 12.4032Z" fill="currentColor"></path></svg> in the cell above.`
)});
  main.variable(observer("viewof groupByRegion")).define("viewof groupByRegion", ["html"], function(html){return(
html`<label style="display: inline-flex; align-items: center; gap: 0.5em;">
  <input type="checkbox" style="margin: 0;">
  <span>Group by Region</span>
</label>`
)});
  main.variable(observer("groupByRegion")).define("groupByRegion", ["Generators", "viewof groupByRegion"], (G, _) => {
    const checkbox = _.querySelector("input[type='checkbox']");
    return G.input(checkbox);
  });
  main.variable(observer("pauseMutable")).define("pauseMutable", ["Mutable"], function(Mutable){return(
new Mutable(false)
)});
  main.variable(observer("currentDateMutable")).define("currentDateMutable", ["Mutable"], function(Mutable){return(
new Mutable(null)
)});
  main.variable(observer("viewof pause")).define("viewof pause", ["html","pauseMutable"], function(html,pauseMutable){
    const button = html`<button data-pause-id="pause-button">⏸ Pause</button>`;
    
    // Use a global WeakMap to track handlers and prevent duplicates
    if (!window._pauseHandlers) {
      window._pauseHandlers = new WeakMap();
    }
    
    // Set up click handler once per button element
    if (!window._pauseHandlers.has(button)) {
      const handler = () => {
        pauseMutable.value = !pauseMutable.value;
        // Update all pause buttons
        document.querySelectorAll('[data-pause-id="pause-button"]').forEach(btn => {
          btn.textContent = pauseMutable.value ? "▶ Play" : "⏸ Pause";
        });
      };
      window._pauseHandlers.set(button, handler);
      button.addEventListener("click", handler);
    }
    
    // Update button text to reflect current state
    button.textContent = pauseMutable.value ? "▶ Play" : "⏸ Pause";
    
    return button;
  });
  main.variable(observer("pause")).define("pause", ["pauseMutable"], function(pauseMutable){
    return pauseMutable;
  });
  main.variable(observer("title")).define("title", ["md"], function(md){return(
md`## UAE Population by Nationality

Estimated population over time. Data: UAE Population Statistics`
)});
  main.variable(observer("chart")).define("chart", ["pauseMutable","currentDateMutable","d3","width","height","bars","axis","labels","ticker","keyframes","duration","x","invalidation"], async function*(pauseMutable,currentDateMutable,d3,width,height,bars,axis,labels,ticker,keyframes,duration,x,invalidation)
{

  // Find starting keyframe index based on current date BEFORE creating chart components
  let startIndex = 0;
  if (currentDateMutable.value) {
    const currentDate = +currentDateMutable.value; // Convert to timestamp for comparison
    let closestIndex = 0;
    let minDiff = Infinity;
    
    // Find the keyframe with the date closest to the current date
    for (let i = 0; i < keyframes.length; i++) {
      const keyframeDate = +keyframes[i][0];
      const diff = Math.abs(keyframeDate - currentDate);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = i;
      }
      // If we find an exact or later match, use it
      if (keyframeDate >= currentDate) {
        startIndex = i;
        break;
      }
    }
    
    // If no later match found, use the closest one
    if (startIndex === 0 && closestIndex > 0) {
      startIndex = closestIndex;
    }
  }

  const svg = d3.create("svg")
      .attr("viewBox", [0, 0, width, height]);

  // Get the starting keyframe for initial render
  const startKeyframe = keyframes[startIndex];
  
  const updateBars = bars(svg);
  const updateAxis = axis(svg);
  const updateLabels = labels(svg);
  const updateTicker = ticker(svg);

  // Initialize chart with the starting keyframe immediately (no transition)
  x.domain([0, startKeyframe[1][0].value]);
  updateAxis(startKeyframe, null);
  updateBars(startKeyframe, null);
  updateLabels(startKeyframe, null);
  updateTicker(startKeyframe, null);

  yield svg.node();

  // Set up invalidation handler once, outside the loop
  let invalidated = false;
  const invalidationPromise = Promise.resolve(invalidation).then(() => {
    invalidated = true;
    svg.interrupt();
  });

  async function waitForResume() {
    while (pauseMutable.value && !invalidated) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  // Start from the calculated start index
  // If we're resuming (startIndex > 0), skip the first iteration since we already rendered it
  for (let i = startIndex + (startIndex > 0 ? 1 : 0); i < keyframes.length; i++) {
    const keyframe = keyframes[i];
    // Check if invalidated before each keyframe
    if (invalidated) {
      break;
    }
    
    // Wait if paused before starting transition
    await waitForResume();
    
    if (invalidated) break;
    
    const transition = svg.transition()
        .duration(duration)
        .ease(d3.easeLinear);

    // Extract the top bar's value.
    x.domain([0, keyframe[1][0].value]);

    updateAxis(keyframe, transition);
    updateBars(keyframe, transition);
    updateLabels(keyframe, transition);
    updateTicker(keyframe, transition);
    
    // Update current date
    currentDateMutable.value = keyframe[0];
    
    // Wait for transition, but interrupt if paused or invalidated
    const transitionEnd = transition.end();
    const pauseCheck = setInterval(() => {
      if (pauseMutable.value || invalidated) {
        svg.interrupt();
      }
    }, 50);
    
    try {
      if (transitionEnd && typeof transitionEnd.then === 'function') {
        await transitionEnd;
      }
    } catch (err) {
      // Transition was interrupted, continue to next keyframe
    } finally {
      clearInterval(pauseCheck);
    }
    
    if (invalidated) break;
    
    // Wait if paused after transition
    await waitForResume();
  }
}
);
  main.variable(observer()).define(["md"], function(md){return(
md`The chart consists of four parts. From bottom to top in *z*-order: the bars, the *x*-axis, the labels, and the ticker showing the current date. I’ve separated these parts so that they’ll be easier to explain individually below.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The animation iterates over each of the keyframes, delegating updates to each of the four chart components and awaiting the [transition’s end](/@d3/transition-end). Linear [easing](/@d3/easing-animations?collection=@d3/d3-ease) enures the animation runs at constant speed.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`(Observable aside: notebooks [run in topological order](/@observablehq/how-observable-runs), hence the chart cell *above* can depend on cells defined *below*. We write notebooks in whatever order we like and let the computer figure out how to run them. Hooray, [literate programming](http://www.literateprogramming.com/)! You can edit this notebook and the chart will re-run automatically: on [invalidation](/@observablehq/invalidation), the animation is interrupted and a new one starts.)`
)});
  main.variable(observer("speed")).define("speed", function(){return(
2.0
)});
  main.variable(observer("duration")).define("duration", ["speed"], function(speed){return(
250 / speed
)});
  main.variable(observer()).define(["md"], function(md){return(
md`You can make the animation faster or slower by adjusting the duration between keyframes in milliseconds.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Data

But what are these keyframes? Data, derived from the source data!`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Take another look at the source data by inspecting the array below. Note that it does not include a *rank* column—we will compute it.`
)});
  main.variable(observer()).define(["data"], function(data){return(
data
)});
  main.variable(observer()).define(["md"], function(md){return(
md`For any given brand, such as Apple, there are multiple entries in the dataset: one per year. We can also see this by [grouping](/@d3/d3-group) by name.`
)});
  main.variable(observer()).define(["d3","data"], function(d3,data){return(
d3.group(data, d => d.name)
)});
  main.variable(observer()).define(["md"], function(md){return(
md`While most brands are defined for the full duration (from 2000 to 2019), and thus have twenty entries, some brands are occasionally missing. Heineken, for instance, is missing from 2005 to 2009 because it fell out of the top 100 tracked by Interbrand.`
)});
  main.variable(observer()).define(["data"], function(data){return(
data.filter(d => d.name === "Heineken")
)});
  main.variable(observer()).define(["md","n"], function(md,n){return(
md`Why do we care about the top 100 when the chart only shows the top ${n}? Having data beyond the top ${n} allows bars that enter or exit to correctly transition from the previous value or to the next value *outside* the top group. And besides, there’s little cost to processing the larger set. If you like, you can increase the value of *n* below for a bigger race.`
)});
  main.variable(observer("n")).define("n", function(){return(
12
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Here’s the full [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) of brand names covering twenty years. It’s larger than yearly top 100 because there’s turnover. (Farewell, Motorola, *we hardly knew ye*.)`
)});
  main.variable(observer("nationalityToRegion")).define("nationalityToRegion", function(){return(
new Map([
  // GCC & Middle East
  ["Emirati", "GCC & Middle East"],
  ["Saudi", "GCC & Middle East"],
  ["Iranian", "GCC & Middle East"],
  ["Iraqi", "GCC & Middle East"],
  ["Jordanian", "GCC & Middle East"],
  ["Lebanese", "GCC & Middle East"],
  ["Palestinian", "GCC & Middle East"],
  ["Syrian", "GCC & Middle East"],
  ["Turkish", "GCC & Middle East"],
  ["Yemeni", "GCC & Middle East"],
  ["Egyptian", "GCC & Middle East"],
  // South Asia
  ["Afghan", "South Asia"],
  ["Bangladeshi", "South Asia"],
  ["Indian", "South Asia"],
  ["Nepalese", "South Asia"],
  ["Pakistani", "South Asia"],
  ["Sri Lankan", "South Asia"],
  // Western Countries
  ["American", "Western Countries"],
  ["British", "Western Countries"],
  ["Canadian", "Western Countries"],
  ["South African", "Western Countries"],
  // East Asia & Pacific
  ["Chinese", "East Asia & Pacific"],
  ["Filipino", "East Asia & Pacific"],
  ["Indonesian", "East Asia & Pacific"],
  // Africa
  ["Ethiopian", "Africa"],
  ["Moroccan", "Africa"],
  ["Nigerian", "Africa"],
  ["Somali", "Africa"],
  ["Sudanese", "Africa"],
  ["Ugandan", "Africa"]
])
)});
  main.variable(observer("groupedData")).define("groupedData", ["data","groupByRegion","nationalityToRegion","d3"], function(data,groupByRegion,nationalityToRegion,d3){return(
groupByRegion ? 
  Array.from(
    d3.rollup(
      data,
      v => d3.sum(v, d => d.value),
      d => +d.date,
      d => nationalityToRegion.get(d.name) || "Other"
    ),
    ([date, regions]) => 
      Array.from(regions, ([region, value]) => ({
        date: new Date(date),
        name: region,
        value: value
      }))
  ).flat() :
  data
)});
  main.variable(observer("names")).define("names", ["groupedData"], function(groupedData){return(
new Set(groupedData.map(d => d.name))
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Similarly, here’s the set of dates. But our approach here is different. We’ll construct a nested [map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) from date and name to value. Then we’ll convert this to an array to order the data chronologically.`
)});
  main.variable(observer("datevalues")).define("datevalues", ["d3","groupedData"], function(d3,groupedData){return(
Array.from(d3.rollup(groupedData, ([d]) => d.value, d => +d.date, d => d.name))
  .map(([date, data]) => [new Date(date), data])
  .sort(([a], [b]) => d3.ascending(a, b))
)});
  main.variable(observer()).define(["md"], function(md){return(
md`(Dates are objects, so we have to do a little dance to construct the map. The dates are first coerced to numbers using + for keys, and then converted back into dates using the Date constructor.)`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Now we’re ready to compute the zero-based rank for each brand. The *rank* function below takes a *value* accessor function, retrieves each brand’s value, sorts the result by descending value, and then assigns rank.`
)});
  main.variable(observer("rank")).define("rank", ["names","d3","n"], function(names,d3,n){return(
function rank(value) {
  const data = Array.from(names, name => ({name, value: value(name)}));
  data.sort((a, b) => d3.descending(a.value, b.value));
  for (let i = 0; i < data.length; ++i) data[i].rank = Math.min(n, i);
  return data;
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Here’s an example, computing the ranked brands for the first date in the dataset. (Inspect the array below to see the result.)`
)});
  main.variable(observer()).define(["rank","datevalues"], function(rank,datevalues){return(
rank(name => datevalues[0][1].get(name))
)});
  main.variable(observer()).define(["md","duration","k"], function(md,duration,k){return(
md`Why bother with a *value* accessor function? Well, because we’re about to do something interesting. 🌶

Rank is an *ordinal* value: a brand can be rank 2 or 3, but never rank 2.345. In the source data, ranks change once per year. If we animated rank changes over the year (${(duration * k) / 1000} seconds), many bars would move up or down simultaneously, making the race hard to follow. Hence we generate interpolated frames within the year to animate rank changes more quickly (${duration} milliseconds), improving readability.

Try disabling interpolation by setting *k* to 1 below, then scroll up to see how this affects the animation.`
)});
  main.variable(observer("k")).define("k", function(){return(
10
)});
  main.variable(observer()).define(["md","tex"], function(md,tex){return(
md`Since our *rank* helper above takes a function, so we can use it to interpolate values [linearly](https://en.wikipedia.org/wiki/Linear_interpolation). If ${tex`a`} is the starting value and ${tex`b`} is the ending value, then we vary the parameter ${tex`t \in [0,1]`} to compute the interpolated value ${tex`a(1 - t) + bt`}. For any missing data—remember, turnover—we treat the value as zero.`
)});
  main.variable(observer("keyframes")).define("keyframes", ["d3","datevalues","k","rank"], function(d3,datevalues,k,rank)
{
  const keyframes = [];
  let ka, a, kb, b;
  for ([[ka, a], [kb, b]] of d3.pairs(datevalues)) {
    for (let i = 0; i < k; ++i) {
      const t = i / k;
      keyframes.push([
        new Date(ka * (1 - t) + kb * t),
        rank(name => (a.get(name) || 0) * (1 - t) + (b.get(name) || 0) * t)
      ]);
    }
  }
  keyframes.push([new Date(kb), rank(name => b.get(name) || 0)]);
  return keyframes;
}
);
  main.variable(observer()).define(["md","n"], function(md,n){return(
md`The last data-processing step—we’re almost there!—is to prepare for enter and exit. An *enter* transition occurs when a brand enters the top ${n}, and an *exit* transition occurs when a brand exits the top ${n}.

For example, between 2001 and 2002, Toyota enters the top 12 (moving from rank 14 to 12) while AT&T exits the top 12 (moving from rank 10 to 17). When animating Toyota’s entrance, we need to know the rank that it was coming from (14), and similarly when animating AT&T’s exit, we need to know the rank it is going to (17).`
)});
  main.variable(observer("nameframes")).define("nameframes", ["d3","keyframes"], function(d3,keyframes){return(
d3.groups(keyframes.flatMap(([, data]) => data), d => d.name)
)});
  main.variable(observer("prev")).define("prev", ["nameframes","d3"], function(nameframes,d3){return(
new Map(nameframes.flatMap(([, data]) => d3.pairs(data, (a, b) => [b, a])))
)});
  main.variable(observer("next")).define("next", ["nameframes","d3"], function(nameframes,d3){return(
new Map(nameframes.flatMap(([, data]) => d3.pairs(data)))
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Bars

Enough with the data. Let’s draw!`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The four chart components, starting with the bars here, are implemented as functions that are passed a [selection](https://github.com/d3/d3-selection) of the chart’s root SVG element. This function *initializes* the component, such as by adding a G element, and returns an *update* function which will be called repeatedly to implement transitions.`
)});
  main.variable(observer("bars")).define("bars", ["n","color","y","x","prev","next"], function(n,color,y,x,prev,next){return(
function bars(svg) {
  let bar = svg.append("g")
      .attr("fill-opacity", 0.6)
    .selectAll("rect");

  return ([date, data], transition) => bar = bar
    .data(data.slice(0, n), d => d.name)
    .join(
      enter => enter.append("rect")
        .attr("fill", color)
        .attr("height", y.bandwidth())
        .attr("x", x(0))
        .attr("y", d => y((prev.get(d) || d).rank))
        .attr("width", d => x((prev.get(d) || d).value) - x(0)),
      update => update,
      exit => exit.transition(transition).remove()
        .attr("y", d => y((next.get(d) || d).rank))
        .attr("width", d => x((next.get(d) || d).value) - x(0))
    )
    .call(bar => bar.transition(transition)
      .attr("y", d => y(d.rank))
      .attr("width", d => x(d.value) - x(0)));
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The update function applies a data-join: D3’s pattern for manipulating the DOM based on data. The key (the second argument to *selection*.data) is the *name*, ensuring that the data is bound consistently. We then use [*selection*.join](/@d3/selection-join) to handle enter, update and exit separately. As discussed above, when bars enter or exit, they transition from the *previous* value on enter or to the *next* value on exit.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`D3 allows you to minimize DOM changes to improve performance. Hence, any attribute that is shared by all bars is applied to the parent G element (fill-opacity). And any attribute that is constant for the life of a given bar but varies between bars is assigned on enter (fill, height, x). Hence, only the minimal set of attributes are transitioned (y, width). To avoid code duplication, enter and update transitions are shared using the merged result of *selection*.join.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Each time the update function is called by the chart, we re-assign the *bar* selection to the result of *selection*.join, thereby maintaining the current selection of bars. We use [*selection*.call](https://github.com/d3/d3-selection/blob/master/README.md#selection_call) to initiate transitions without breaking the method chain.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The parent *transition* is passed in by the chart, allowing the child transitions to inherit timing parameters.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Labels

As you might expect, the labels are implemented similarly to the bars.`
)});
  main.variable(observer("labels")).define("labels", ["n","x","prev","y","next","textTween","formatNumber","d3"], function(n,x,prev,y,next,textTween,formatNumber,d3){return(
function labels(svg) {
  // Create temporary text elements for measuring text width
  // Ensure they're properly styled to match actual labels exactly
  // Note: We can't use display:none or visibility:hidden as it affects getBBox()
  // Instead, we position them off-screen
  const measureTextBold = svg.append("text")
      .style("font", "bold 12px var(--sans-serif)")
      .style("font-variant-numeric", "tabular-nums")
      .style("font-weight", "bold")
      .attr("text-anchor", "start")
      .attr("x", -10000) // Position off-screen instead of hiding
      .attr("y", -10000);
  
  const measureTextNormal = svg.append("text")
      .style("font", "bold 12px var(--sans-serif)")
      .style("font-variant-numeric", "tabular-nums")
      .style("font-weight", "normal") // Value text uses normal weight
      .attr("text-anchor", "start")
      .attr("x", -10000)
      .attr("y", -10000);

  // Cache for text width measurements to avoid repeated DOM queries
  const textWidthCache = new Map();

  function getTextWidth(text, isBold = true) {
    // Create cache key that includes font weight
    const cacheKey = `${text}:${isBold ? 'bold' : 'normal'}`;
    
    // Use cache if available
    if (textWidthCache.has(cacheKey)) {
      return textWidthCache.get(cacheKey);
    }
    
    // Use the appropriate measurement element
    const measureText = isBold ? measureTextBold : measureTextNormal;
    
    // Set the text and ensure it's rendered
    measureText.text(text);
    
    // Force a reflow to ensure the text is measured accurately
    const node = measureText.node();
    if (node) {
      // Use getBBox for accurate measurement
      // Force the browser to calculate layout
      node.getBBox();
      const bbox = node.getBBox();
      const width = bbox.width || 0;
      
      // Add a safety margin to account for measurement inaccuracies
      // and ensure we don't cut off text
      const measuredWidth = width > 0 ? width : 0;
      
      // Cache the result
      textWidthCache.set(cacheKey, measuredWidth);
      return measuredWidth;
    }
    
    // Fallback: estimate based on character count (more conservative)
    return text.length * (isBold ? 8 : 7); // Bold is slightly wider
  }

  function positionLabel(d, value, rank) {
    // Calculate bar width in pixels
    const barStart = x(0);
    const barEnd = x(value);
    const barWidth = Math.abs(barEnd - barStart);
    
    // Ensure we have a valid bar width
    if (barWidth <= 0 || !isFinite(barWidth)) {
      // If bar is invalid, default to left side
      return { anchor: "start", x: 6 };
    }
    
    // Measure both the name and the formatted value
    // Since they're stacked vertically, we need the width of the wider one
    // Name uses bold font, value uses normal font
    const nameWidth = getTextWidth(d.name, true); // bold
    const formattedValue = formatNumber(value);
    const valueWidth = getTextWidth(formattedValue, false); // normal
    
    // Use the maximum width (the wider of name or value)
    const textWidth = Math.max(nameWidth, valueWidth);
    
    // Add padding (10% of text width, minimum 8px for small text)
    // Increased minimum padding to be more conservative
    const padding = Math.max(textWidth * 0.1, 8);
    
    // Minimum bar width threshold to avoid flickering on very small bars
    // If bar is too small, always put label on the left
    const minBarWidth = 40; // Increased threshold
    if (barWidth < minBarWidth) {
      return { anchor: "start", x: 6 };
    }
    
    // Check if label fits inside the bar with padding
    // We need: textWidth + padding < barWidth
    // Add extra safety margin (20% more than needed) to account for measurement errors
    const safetyMargin = 1.2; // 20% safety margin
    const totalNeeded = (textWidth + padding) * safetyMargin;
    
    if (totalNeeded < barWidth) {
      // Label fits inside - position on the right (inside the bar)
      return { anchor: "end", x: -6 };
    } else {
      // Label doesn't fit - position on the left (outside the bar)
      return { anchor: "start", x: 6 };
    }
  }

  let label = svg.append("g")
      .style("font", "bold 12px var(--sans-serif)")
      .style("font-variant-numeric", "tabular-nums")
    .selectAll("text");

  return ([date, data], transition) => label = label
    .data(data.slice(0, n), d => d.name)
    .join(
      enter => enter.append("text")
        .attr("transform", d => `translate(${x((prev.get(d) || d).value)},${y((prev.get(d) || d).rank)})`)
        .attr("y", y.bandwidth() / 2)
        .attr("dy", "-0.25em")
        .text(d => d.name)
        .each(function(d) {
          const pos = positionLabel(d, (prev.get(d) || d).value, (prev.get(d) || d).rank);
          d3.select(this)
            .attr("text-anchor", pos.anchor)
            .attr("x", pos.x);
        })
        .call(text => text.append("tspan")
          .attr("fill-opacity", 0.7)
          .attr("font-weight", "normal")
          .attr("dy", "1.15em")
          .each(function(d) {
            const pos = positionLabel(d, (prev.get(d) || d).value, (prev.get(d) || d).rank);
            d3.select(this).attr("x", pos.x);
          })),
      update => update,
      exit => exit.transition(transition).remove()
        .attr("transform", d => `translate(${x((next.get(d) || d).value)},${y((next.get(d) || d).rank)})`)
        .each(function(d) {
          const pos = positionLabel(d, (next.get(d) || d).value, (next.get(d) || d).rank);
          d3.select(this)
            .attr("text-anchor", pos.anchor)
            .attr("x", pos.x);
          d3.select(this).select("tspan")
            .attr("x", pos.x);
        })
        .call(g => g.select("tspan").tween("text", d => textTween(d.value, (next.get(d) || d).value)))
    )
    .call(bar => {
      const t = bar.transition(transition)
        .attr("transform", d => `translate(${x(d.value)},${y(d.rank)})`);
      
      t.each(function(d) {
        const startPos = positionLabel(d, (prev.get(d) || d).value, (prev.get(d) || d).rank);
        const endPos = positionLabel(d, d.value, d.rank);
        
        // If anchor changes, set it immediately (can't interpolate discrete values)
        if (startPos.anchor !== endPos.anchor) {
          d3.select(this).attr("text-anchor", endPos.anchor);
        }
      });
      
      t.attrTween("x", function(d) {
        const startPos = positionLabel(d, (prev.get(d) || d).value, (prev.get(d) || d).rank);
        const endPos = positionLabel(d, d.value, d.rank);
        return d3.interpolateNumber(startPos.x, endPos.x);
      });
      
      t.select("tspan")
        .attrTween("x", function(d) {
          const startPos = positionLabel(d, (prev.get(d) || d).value, (prev.get(d) || d).rank);
          const endPos = positionLabel(d, d.value, d.rank);
          return d3.interpolateNumber(startPos.x, endPos.x);
        })
        .tween("text", d => textTween((prev.get(d) || d).value, d.value));
    })
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`There are two labels per bar: the name and the value; a TSPAN element is used for the latter. We set the *x* attribute of both elements so they are right-aligned, and use the *transform* attribute (and *y* and *dy*) to position text. (See the [SVG specification](https://www.w3.org/TR/SVG11/text.html#TextElement) for more on text elements.)`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`D3 doesn’t transition text by default: this would require parsing human-readable numbers, and a cross-fade is often preferable. Fortunately we can transition text by assigning *element*.textContent in a [custom tween](https://github.com/d3/d3-transition/blob/master/README.md#transition_tween). This will be easier if the proposed [*transition*.textTween](https://github.com/d3/d3-transition/issues/91) is added.`
)});
  main.variable(observer("textTween")).define("textTween", ["d3","formatNumber"], function(d3,formatNumber){return(
function textTween(a, b) {
  const i = d3.interpolateNumber(a, b);
  return function(t) {
    this.textContent = formatNumber(i(t));
  };
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Since the value labels change sixty times per second, we use [tabular figures](https://practicaltypography.com/alternate-figures.html#tabular-and-proportional-figures) to reduce jitter and improve readability. Try commenting out the [font-variant-numeric](https://drafts.csswg.org/css-fonts-3/#propdef-font-variant-numeric) style above to see its effect!`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The function below is used to [format](https://github.com/d3/d3-format) values as whole numbers. If you want decimal values, adjust accordingly.`
)});
  main.variable(observer("formatNumber")).define("formatNumber", ["d3"], function(d3){return(
d3.format(",d")
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Axis

Our *x*-axis is top-anchored and slightly customized.`
)});
  main.variable(observer("axis")).define("axis", ["margin","d3","x","width","barSize","n","y"], function(margin,d3,x,width,barSize,n,y){return(
function axis(svg) {
  const g = svg.append("g")
      .attr("transform", `translate(0,${margin.top})`);

  const axis = d3.axisTop(x)
      .ticks(width / 160)
      .tickSizeOuter(0)
      .tickSizeInner(-barSize * (n + y.padding()));

  return (_, transition) => {
    g.transition(transition).call(axis);
    g.select(".tick:first-of-type text").remove();
    g.selectAll(".tick:not(:first-of-type) line").attr("stroke", "white");
    g.select(".domain").remove();
  };
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Not much to say here. We use D3’s [margin convention](/@d3/chart-template). The suggested tick count is derived from Observable’s responsive [*width*](https://github.com/observablehq/stdlib/blob/master/README.md#width), so it works on both small and large screens. The tick size is negative so that the tick lines overlay the bars. And we use [post-selection](https://observablehq.com/@d3/styled-axes)—modifying the elements generated by the axis—to remove the domain path and change the tick line color.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Ticker

The “ticker” in the bottom-right corner shows the current date.`
)});
  main.variable(observer("ticker")).define("ticker", ["barSize","width","margin","n","formatDate","keyframes"], function(barSize,width,margin,n,formatDate,keyframes){return(
function ticker(svg) {
  const now = svg.append("text")
      .style("font", `bold ${barSize}px var(--sans-serif)`)
      .style("font-variant-numeric", "tabular-nums")
      .attr("text-anchor", "end")
      .attr("x", width - 6)
      .attr("y", margin.top + barSize * (n - 0.45))
      .attr("dy", "0.32em")
      .text(formatDate(keyframes[0][0]));

  return ([date], transition) => {
    if (transition && transition.end) {
      const endPromise = transition.end();
      if (endPromise && typeof endPromise.then === 'function') {
        endPromise.then(() => {
          now.text(formatDate(date));
        }).catch((err) => {
          // Transition was interrupted, update date immediately
          now.text(formatDate(date));
        });
      } else {
        // Fallback: update immediately
        now.text(formatDate(date));
      }
    } else {
      // No transition, update immediately
      now.text(formatDate(date));
    }
  };
}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The keyframe’s *date* represents the date at the *end* of the transition; hence, the displayed date is updated when the *transition*.end promise resolves.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`The function below is used to [format](https://github.com/d3/d3-time-format) dates as four-digit years. If you want a more precise display for shorter time periods, adjust as appropriate.`
)});
  main.variable(observer("formatDate")).define("formatDate", ["d3"], function(d3){return(
d3.utcFormat("%Y")
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Color

That concludes our chart components! Only a few odds and ends left, such as this [ordinal scale](/@d3/d3-scaleordinal?collection=@d3/d3-scale) mapping from category name to color. I chose the Tableau10 [scheme](/@d3/color-schemes) because it is less saturated than Category10.`
)});
  main.variable(observer("color")).define("color", ["d3","groupedData"], function(d3,groupedData)
{
  const scale = d3.scaleOrdinal(d3.schemeTableau10);
  if (groupedData.some(d => d.category !== undefined)) {
    const categoryByName = new Map(groupedData.map(d => [d.name, d.category]))
    scale.domain(Array.from(categoryByName.values()));
    return d => scale(categoryByName.get(d.name));
  }
  return d => scale(d.name);
}
);
  main.variable(observer()).define(["md"], function(md){return(
md`This code adapts to the data: if the data defines a *category* field, this field determines the color; otherwise, the *name* field is used. This means your replacement data can omit the category field and you’ll still have varying color, making it easier to follow bars as they move up or down.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`I’ve assumed that the category for a given name never changes. If that’s not true of your data, you’ll need to change this scale implementation and implement fill transitions in the bar component above.`
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Position

The *x*-scale is linear. The chart mutates the domain as the animation runs.`
)});
  main.variable(observer("x")).define("x", ["d3","margin","width"], function(d3,margin,width){return(
d3.scaleLinear([0, 1], [margin.left, width - margin.right])
)});
  main.variable(observer()).define(["md","n"], function(md,n){return(
md`The *y*-scale is a [band scale](/@d3/d3-scaleband?collection=@d3/d3-scale), but it’s a bit unusual in that the domain covers *n* + 1 = ${n + 1} ranks, so that bars can enter and exit.`
)});
  main.variable(observer("y")).define("y", ["d3","n","margin","barSize"], function(d3,n,margin,barSize){return(
d3.scaleBand()
    .domain(d3.range(n + 1))
    .rangeRound([margin.top, margin.top + barSize * (n + 1 + 0.1)])
    .padding(0.1)
)});
  main.variable(observer()).define(["md"], function(md){return(
md`This chart’s also a little unusual in that the height is specified indirectly: it’s based on the *bar* height (below) and the number of bars (*n*). This means we can easily change the number of bars and the chart will resize automatically.`
)});
  main.variable(observer("height")).define("height", ["margin","barSize","n"], function(margin,barSize,n){return(
margin.top + barSize * n + margin.bottom
)});
  main.variable(observer("barSize")).define("barSize", function(){return(
48
)});
  main.variable(observer("margin")).define("margin", function(){return(
{top: 16, right: 6, bottom: 6, left: 0}
)});
  main.variable(observer()).define(["md"], function(md){return(
md`## Libraries

We’re using d3@6 for its lovely new [d3.group](/@d3/d3-group) method.`
)});
  main.variable(observer("d3")).define("d3", ["require"], function(require){return(
require("d3@6")
)});
  main.variable(observer()).define(["md"], function(md){return(
md`Thanks for reading! 🙏

Please send any corrections or comments via [suggestion](/@observablehq/suggestions-and-comments), or let me know your thoughts and questions on [Twitter](https://twitter.com/mbostock).`
)});
  return main;
}
