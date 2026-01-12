// --- IMPORTS SECTION ---
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { decode } from 'base64-arraybuffer';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Image, Keyboard, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import 'react-native-url-polyfill/auto'; // Ye sabse upar hi rehna chahiye
import { supabase } from '../../lib/supabase';
import Auth from './auth';
import TopicDetails from './topicdetails';
// 👇 YE DONO IMPORT KARO (Ye hai Network Error ka Ilaaj)
import * as FileSystem from 'expo-file-system/legacy'; // Legacy use kiya taake error na aaye
// import { Stack } from 'expo-router'; // ye ni krna
import { useFocusEffect } from '@react-navigation/native';

const Stack = createStackNavigator();

type Topic = {
  id: any;
  title: string;
  status: number;
  user_id: string;
  image_url?: string;
}

function HomeScreen({ navigation }: any) {
  const [topic, setTopic] = useState('');
  const [topicsList, setTopicsList] = useState<Topic[]>([]); // 1. List ke liye jagah banayi
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [image, setImage] = useState<string | null>(null);

// 2. Jaise hi screen khule, Data mangwao
// useEffect(() => {
  // fetchTopics();
// }, []);
useFocusEffect(
  useCallback(() => {
  fetchTopics();
    
    // const fetchTopics= async () => {
    //   const { data, error } = await supabase
    //   .from('study_topics')
    //   .select('*')
    //   .order('created_at', { ascending: false});

    // if (error) {
    //   Alert.alert("Error Fetching Data", error.message);
    // }else {
    //   setTopicsList(data); // 3. Data state mein daal do
    //   setRefreshing(false); // Ghumna band kro
    // }
  // }
},[]
  )
);


// --- FUNCTION 1: Gallery Kholo ---

const pickImage = async () => {
  //Permission Mangoo
  // Yaha pr hm user se bol rhe hai k image select kro gallery main se
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      // uri image ka phone k ander address hota hai jo result obj k ander assets ki array main store hota hai
      setImage(result.assets[0].uri);  // Photo Select Ho gayi
    }
};

// --- FUNCTION 2: Upload Logic (Heavy Lifter) ---
  // --- FUNCTION 2: Upload Logic (Bulletproof Wala) ---
  const uploadImageToSupabase = async (uri: string) => {
    try {
      // 1. File ka extension nikalo
      const ext = uri.substring(uri.lastIndexOf('.') + 1);
      const fileName = `${Date.now()}.${ext}`;

      // 2. File ko Base64 mein padho (FileSystem Legacy se)
      // image file ka address (uri) ko read kar rhe hain or content ko base64 main convert kar rhe hain taaqe supabase main upload kar skein
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 3. Base64 ko ArrayBuffer banao (Supabase ko ye pasand hai)
      // jo hmne base64 main file read ki hai usko ab arraybuffer main convert kar rhe hain
      const fileData = decode(base64);

      // 4. Upload karo
      const { data, error } = await supabase.storage
        .from('images')
        .upload(fileName, fileData, {
          contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`, 
          upsert: false
        });

      if (error) {
        throw error;
      }

      // 5. Public URL wapas karo

      const { data: urlData } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);

      return urlData.publicUrl;

    } catch (error) {
      console.log("Upload Error: ", error);
      Alert.alert("Upload Failed", (error as any).message || "Network issue");
      return null;
    }
  };
  

// --- FETCH FUNCTION (Read) ---
async function fetchTopics() {

  setRefreshing(true); // Ghumna Shuru karo

  // Supabase query: "study_topics" se SAB KUCH (*) le aao, aur naye wale upar rakho
  const { data, error } = await supabase
  .from('study_topics')
  .select('*')
  .order('created_at', { ascending: false});

  if (error) {
    Alert.alert("Error Fetching Data", error.message);
  }else {
    setTopicsList(data); // 3. Data state mein daal do
  }

  setRefreshing(false); // Ghumna band kro
}

  // 👇 Ye Function Data Bhejega
  async function addNewTopic() {
    
    if (topic.trim() === "") {
      Alert.alert("Error", "Bhai kuch likh to sahi!");
      return;
    }

    setLoading(true);
    Keyboard.dismiss(); // Keyboard neeche gira do


    // --- STEP 1: Pata karo kaun User logged in hai ---
    const {data: {user}} = await supabase.auth.getUser();

    if (!user) {
      Alert.alert("Error", "User pehchana ni gaya, Dubara try kro.");
      setLoading(false);
      return;
    }

    let uploadedUrl = null;

    // A. Agar Image select hui hai, to pehle Upload karo
    if (image) {
      uploadedUrl = await uploadImageToSupabase(image);

      if (!uploadedUrl) {
        Alert.alert("Upload Failed, Image upload ni hui pr topic try kr rhe hai");
      }
    }

    // B. Ab Database mein save karo (Image URL ke saath)
      const { error } = await supabase.from('study_topics').insert({
        title: topic,
        week: 1,
        day: 1,
        status: 0,
        user_id: user.id,
        image_url: uploadedUrl // Yahan URL bhejo
      });

      if (error) {
        Alert.alert("MAsla hai koi!", error.message);
      }
      else{
        Alert.alert("Mubarakaaaa!", "Topic add ho gaya LAalee");
        setTopic(''); // Input khali kar do
        setImage(null); //Image reset kr di
        fetchTopics(); // List ko refresh kar do
      }
      setLoading(false);
    }
   

    

// --- UPDATE FUNCTION (Single Tap) ---
  // --- UPDATE FUNCTION (Single Tap) ---
  async function toggleStatus(id: any, currentStatus: number) {
    // Agar 0 hai to 1 karo, 1 hai to 0 karo
    const newStatus = currentStatus === 0 ? 1 : 0;

    const { error } = await supabase
      .from('study_topics')
      .update({ status: newStatus })
      .eq('id', id); // 👈 BOHT ZAROORI: Sirf isi ID wale ko update karo

    if (error) {
      Alert.alert("Update Error", error.message);
    } else {
      fetchTopics(); // List refresh karo taake naya status dikhe
    }
  }

  // --- DELETE FUNCTION (Long Press) ---
  async function deleteTopic(id: any) {
    Alert.alert(
      "Delete Topic",
      "Pakka uda dun?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Uda Do 🗑️", 
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('study_topics')
              .delete()
              .eq('id', id); // 👈 Sirf isi ID wale ko delete karo

            if (error) Alert.alert("Delete Error", error.message);
            else fetchTopics(); // Refresh
          }
        }
      ]
    );
  }


  return (
    

    <View style={styles.container}>
      <Text style={styles.header}>📚 Aaj Kya Padhenge?</Text>
      
      <View style={styles.inputContainer}>
        <TextInput 
          placeholder="Naya topic likho (e.g. Hooks)" 
          placeholderTextColor={'#888'}
          style={styles.input}
          value={topic}
          onChangeText={(text) => setTopic(text)}
        />

        <TouchableOpacity onPress={pickImage} style={{justifyContent: 'center', padding: 10}}>
          <Text style={{ fontSize: 24 }}>{image ? "📸✅" : "📷"}</Text>

        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.addBtn} 
          onPress={addNewTopic}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? "..." : "Add"}</Text>
        </TouchableOpacity>
      </View>

{/* --- Filter Tabs --- */}
      <View style={{flexDirection: 'row', marginBottom: 20, backgroundColor: '#e0e0e0', borderRadius: 12, padding: 4}}>
        <TouchableOpacity onPress={() => setActiveTab(0)}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 10,
            backgroundColor: activeTab === 0 ? 'white' : 'transparent',
            alignItems: 'center',
          }}
          >
            <Text style={{fontWeight: 'bold', color: activeTab === 0 ? 'black' : 'gray'}}>⏳ Pending</Text>

        </TouchableOpacity>

        <TouchableOpacity 
        onPress={() => setActiveTab(1)}
        style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 10,
            backgroundColor: activeTab === 1 ? 'white' : 'transparent',
            alignItems: 'center',
          }}
        >

          <Text style={{ fontWeight: 'bold', color: activeTab === 1 ? 'green' : 'gray' }}>✅ Completed</Text>

        </TouchableOpacity>

      </View>

      {/* 3. List Section (FlatList) */}
      <View style={styles.listContainer}>
        <FlatList
  data={topicsList.filter((item) => item.status === activeTab) }
  keyExtractor={(item) => item.id.toString()}



  refreshControl={
    <RefreshControl
      refreshing={refreshing}
      onRefresh={fetchTopics}
      colors={['tomato']}
      tintColor={'tomato'}
    />
  }

  ListEmptyComponent={
    <View style={{alignItems: 'center', marginTop: 50}}>
      <Text style={{fontSize: 50}}>😴</Text>
      <Text style={{color: 'gray', marginTop: 10}}>
        {activeTab === 0 ? "Koi kaam ni chora, ja Ayeashi kr" : "Kuch krle abhi rash lga pra hai kaam ka Pending main, sharam kr kuch!"}
      </Text>
    </View>
  }


  renderItem={({ item }) => (
    <View style={styles.card}>
    <TouchableOpacity 
      // style={styles.card}
      onPress={() => navigation.navigate('TopicDetails', { topicId: item.id})} // Detail Screen pr jao
        
      onLongPress={() => deleteTopic(item.id)}           // Daba ke rakhne pe Delete
    >
      <View style={{flex: 1}}>

        {item.image_url && (
          <Image
          source={{ uri: item.image_url}}
          style={{width: 50, height: 50, borderRadius: 10, marginBottom: 5}}
          />
        )}
        
        <Text style={[
            styles.cardTitle, 
            item.status === 1 && { textDecorationLine: 'line-through', color: 'gray' } // Agar done hai to kaat do
        ]}>
            {item.title}
        </Text>
      </View>
      </TouchableOpacity>

      <TouchableOpacity 
      onPress={() => toggleStatus(item.id, item.status)}
      // style={styles.card}
      >
      {/* Status Icon */}
      <Text style={{fontSize: 20}}>
        {item.status === 0 ? "⏳" : "✅"}
      </Text>
    </TouchableOpacity>
    </View>
  )}
/>

        {/* </FlatList> */}

      </View>
    </View>
    
  );
}

// --- Screen 2: Profile ---
function ProfileScreen() {
  return (
    <View style={[styles.container, { backgroundColor: '#f0f0f0' }]}>
      <Text style={styles.text}>👤 User Profile</Text>
      {/* Logout button temporary yahan bhi laga sakte ho check karne ke liye */}
      <TouchableOpacity onPress={() => supabase.auth.signOut()} style={{marginTop: 20}}>
          <Text style={{color: 'blue'}}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

// --- Screen 3: Settings ---
function SettingsScreen() {
  return (
    <View style={[styles.container, {backgroundColor: '#333'}]}>
      <Text style={[styles.text, {color: '#fff'}]}>⚙️ Settings</Text>
      <View style={styles.circle}></View>
      <Text style={styles.subtext}>Sarim Zaidi</Text>
      
      <View style={styles.btn}>
        <TouchableOpacity 
          style={[styles.btnSetting, {backgroundColor: 'blue'}]}
        >
          <Text style={styles.btnText}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnSetting, {backgroundColor: 'red'}]}
          onPress={() => supabase.auth.signOut()} // Logout logic yahan bhi laga di
        >
          <Text style={styles.btnText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
      <Tab.Navigator
              screenOptions={({ route }) => ({
                tabBarIcon: ({ focused, color, size }) => {
                  let iconName;

                  if (route.name === 'Home') {
                    iconName = focused ? 'home' : 'home-outline';
                  } else if (route.name === 'Profile') {
                    iconName = focused ? 'person' : 'person-outline';
                  } else if (route.name === 'Settings') {
                    iconName = focused ? 'settings' : 'settings-outline';
                  }

                  return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: 'tomato',
                tabBarInactiveTintColor: 'gray',
                tabBarStyle: { 
                  backgroundColor: '#1c1c1e',
                  borderTopWidth: 0,
                  height: 60,
                  paddingBottom: 5
                },
                tabBarLabelStyle: {
                  fontSize: 12,
                  fontWeight: 'bold',
                },
                headerShown: true,
              })}
            >
              <Tab.Screen name="Home" component={HomeScreen} />
              <Tab.Screen name="Profile" component={ProfileScreen} />
              <Tab.Screen name="Settings" component={SettingsScreen} />
            </Tab.Navigator>
  )
}

export default function App() {

  const [session, setSession] = useState<any>(null);

  // --- 👇 YAHAN THI GALTI (Ab Fix Hai) ---
  useEffect(() => {
    // 1. Initial Session Check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    // 2. Listen for Auth Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // Cleanup (Good practice)
    return () => subscription.unsubscribe();
  }, []); 
  // --- 👆 FIX COMPLETE ---

  return (

    // <NavigationContainer> // Icko Hatana Pare ga qk backend pr by default ek hota hai 
    <View style={{flex: 1}}> 
        {session && session.user ? (

              // SCENE 1: Agar User Hai -> Tabs Dikhao
            <Stack.Navigator>
              <Stack.Screen 
                    name="MainTabs" 
                    component={MainTabs} 
                    options={{ headerShown: false }} 
              />
              <Stack.Screen 
                    name="TopicDetails"
                    component={TopicDetails}
                    options={{ title: 'Topic Details' }}
              />
            </Stack.Navigator>
            
            
        ) : (
            // SCENE 2: Agar User Nahi Hai -> Login Screen Dikhao
               <Stack.Navigator>
                <Stack.Screen name="Auth" component={Auth} options={{ headerShown: false }} />
               </Stack.Navigator>
              //  <Auth />
        )}
    </View>
    // </NavigationContainer> // icko hatana pare ga qk backend pr by default ek hota hai
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50, // Thoda upar se jagah chodi
    paddingHorizontal: 20, // Side se jagah chodi
    backgroundColor: '#f5f5f5', // Halka Grey background
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
  // --- Input Section ---
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#fff',
    color: 'black', // 👈 Zaroori: Likhte waqt text black dikhe
    fontSize: 16,
  },
  addBtn: {
    backgroundColor: 'tomato',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  // --- List Section ---
  listContainer: {
    flex: 1, // Baki jagah list legi
  },
  card: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    // Shadow (Parchayi)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3, 
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'black', // 👈 Zaroori: Saved topic black dikhe
  },
  // Ye Circle Styles (Settings screen ke liye)
  circle: {
    marginTop: 30,
    height: 150,
    width: 150,
    borderRadius: 100,
    backgroundColor: '#fafa08',
    alignSelf: 'center', // Center mein laane ke liye
  },
  subtext: {
    marginTop: 20,
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  btn: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 20,
    justifyContent: 'center',
  },
  btnSetting: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  // Profile/Settings text (Common)
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  }
});